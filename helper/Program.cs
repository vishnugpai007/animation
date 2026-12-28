using System.Text;
using System.Text.Json;
using Windows.Media.Control;

Console.OutputEncoding = Encoding.UTF8;

var outputLock = new object();
GlobalSystemMediaTransportControlsSession? currentSession = null;
var cts = new CancellationTokenSource();

Console.CancelKeyPress += (_, e) =>
{
    e.Cancel = true;
    cts.Cancel();
};

var manager = await GlobalSystemMediaTransportControlsSessionManager.RequestAsync();
manager.CurrentSessionChanged += (_, _) => _ = AttachAndEmitAsync(manager.GetCurrentSession());

await AttachAndEmitAsync(manager.GetCurrentSession());

try
{
    await Task.Delay(Timeout.Infinite, cts.Token);
}
catch (TaskCanceledException)
{
    // Exiting cleanly on Ctrl+C.
}

Unsubscribe(currentSession);

async Task AttachAndEmitAsync(GlobalSystemMediaTransportControlsSession? session)
{
    lock (outputLock)
    {
        if (currentSession != session)
        {
            Unsubscribe(currentSession);
            currentSession = session;
            if (currentSession is not null)
            {
                currentSession.MediaPropertiesChanged += OnSessionChanged;
                currentSession.PlaybackInfoChanged += OnSessionChanged;
                currentSession.TimelinePropertiesChanged += OnSessionChanged;
            }
        }
    }

    await EmitStateAsync(session);
}

void Unsubscribe(GlobalSystemMediaTransportControlsSession? session)
{
    if (session is null) return;
    session.MediaPropertiesChanged -= OnSessionChanged;
    session.PlaybackInfoChanged -= OnSessionChanged;
    session.TimelinePropertiesChanged -= OnSessionChanged;
}

void OnSessionChanged(GlobalSystemMediaTransportControlsSession sender, object args)
{
    _ = EmitStateAsync(sender);
}

async Task EmitStateAsync(GlobalSystemMediaTransportControlsSession? session)
{
    if (session is null)
    {
        WriteJson(new { status = "idle" });
        return;
    }

    try
    {
        var media = await session.TryGetMediaPropertiesAsync();
        var playback = session.GetPlaybackInfo();
        var timeline = session.GetTimelineProperties();

        var isPlaying = playback?.PlaybackStatus ==
            GlobalSystemMediaTransportControlsSessionPlaybackStatus.Playing;

        var payload = new
        {
            title = media?.Title ?? string.Empty,
            artist = media?.Artist ?? string.Empty,
            album = media?.AlbumTitle ?? string.Empty,
            durationMs = (long)timeline.EndTime.TotalMilliseconds,
            positionMs = (long)timeline.Position.TotalMilliseconds,
            updatedAt = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds(),
            isPlaying
        };

        if (string.IsNullOrWhiteSpace(payload.title))
        {
            WriteJson(new { status = "idle" });
            return;
        }

        WriteJson(payload);
    }
    catch
    {
        WriteJson(new { status = "idle" });
    }
}

void WriteJson(object value)
{
    var line = JsonSerializer.Serialize(value);
    lock (outputLock)
    {
        Console.WriteLine(line);
        Console.Out.Flush();
    }
}
