import { AccessToken, RoomServiceClient } from 'livekit-server-sdk'
import { TrackSource } from 'livekit-server-sdk'
import { getLiveKitConfiguration } from './env.js'

export function liveKitClientUrl(url = getLiveKitConfiguration().url): string {
  return url.replace(/^https:/i, 'wss:').replace(/^http:/i, 'ws:')
}

export function liveKitRoomService(): RoomServiceClient {
  const { url, apiKey, apiSecret } = getLiveKitConfiguration()
  const apiUrl = url.replace(/^wss:/i, 'https:').replace(/^ws:/i, 'http:')
  return new RoomServiceClient(apiUrl, apiKey, apiSecret)
}

export async function createRoomToken(input: {
  room: string
  identity: string
  participantId: string
  displayName: string
  canPublishScreen: boolean
  roomAdmin?: boolean
}): Promise<string> {
  const { apiKey, apiSecret } = getLiveKitConfiguration()
  const token = new AccessToken(apiKey, apiSecret, {
    identity: input.identity,
    name: input.displayName,
    metadata: JSON.stringify({ participant_id: input.participantId }),
    ttl: '10m',
  })
  token.addGrant({
    roomJoin: true,
    room: input.room,
    canPublish: true,
    canSubscribe: true,
    canPublishData: true,
    ...(input.roomAdmin ? { roomAdmin: true } : {}),
    canPublishSources: [
      TrackSource.CAMERA,
      TrackSource.MICROPHONE,
      ...(input.canPublishScreen ? [TrackSource.SCREEN_SHARE, TrackSource.SCREEN_SHARE_AUDIO] : []),
    ],
  })
  return token.toJwt()
}

export const LIVEKIT_MEDIA_LIMIT = 200
