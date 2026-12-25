import { VoiceNoteAudio } from "./types"

export const IS_VOICE_MESSAGE = 8192

export interface SendOutcome {
    messageId?: string
    fallback: boolean
}

/**
 * Send a native Discord voice note (the waveform bubble) to a channel.
 *
 * Flow: request an attachment upload URL, PUT the OGG/Opus bytes, then post
 * the message with flag 8192 (IS_VOICE_MESSAGE) plus duration_secs and the
 * base64 waveform. Voice notes cannot carry text/embeds/components, so the
 * note is sent alone.
 *
 * If Discord rejects the voice-note format (missing permission, API change),
 * falls back to a plain audio attachment so mommy is still heard.
 */
export async function sendVoiceNote(
    client: any,
    channelId: string,
    audio: VoiceNoteAudio,
    fetchFn: typeof fetch = fetch
): Promise<SendOutcome> {
    const token: string | undefined = client?.token ?? undefined
    if (token) {
        try {
            const messageId = await sendViaApi(token, channelId, audio, fetchFn)
            return { messageId, fallback: false }
        } catch {
            // fall through to attachment fallback
        }
    }
    const channel = await resolveChannel(client, channelId)
    if (!channel?.send) throw new Error(`ForgeMommy: channel ${channelId} not found or not sendable`)
    const sent = await channel.send({
        files: [{ attachment: audio.ogg, name: "voice-message.ogg" }],
    })
    return { messageId: sent?.id, fallback: true }
}

async function resolveChannel(client: any, channelId: string): Promise<any> {
    return client?.channels?.cache?.get(channelId) ?? (await client?.channels?.fetch?.(channelId).catch(() => null))
}

async function sendViaApi(token: string, channelId: string, audio: VoiceNoteAudio, fetchFn: typeof fetch): Promise<string> {
    const headers = { Authorization: `Bot ${token}`, "Content-Type": "application/json" }
    const base = "https://discord.com/api/v10"

    const uploadRes = await fetchFn(`${base}/channels/${channelId}/attachments`, {
        method: "POST",
        headers,
        body: JSON.stringify({ files: [{ filename: "voice-message.ogg", file_size: audio.ogg.length }] }),
    })
    if (!uploadRes.ok) throw new Error(`attachment upload request failed: ${uploadRes.status}`)
    const upload = (await uploadRes.json()) as any
    const slot = upload?.attachments?.[0]
    if (!slot?.upload_url || !slot?.upload_filename) throw new Error("no upload slot returned")

    const putRes = await fetchFn(slot.upload_url, {
        method: "PUT",
        headers: { "Content-Type": "audio/ogg" },
        body: new Uint8Array(audio.ogg),
    })
    if (!putRes.ok) throw new Error(`audio upload failed: ${putRes.status}`)

    const msgRes = await fetchFn(`${base}/channels/${channelId}/messages`, {
        method: "POST",
        headers,
        body: JSON.stringify({
            flags: IS_VOICE_MESSAGE,
            attachments: [{
                id: "0",
                filename: "voice-message.ogg",
                uploaded_filename: slot.upload_filename,
                duration_secs: Math.max(0.1, Math.round(audio.durationSecs * 10) / 10),
                waveform: audio.waveform,
            }],
        }),
    })
    if (!msgRes.ok) throw new Error(`voice message post failed: ${msgRes.status}`)
    const message = (await msgRes.json()) as any
    return message?.id
}
