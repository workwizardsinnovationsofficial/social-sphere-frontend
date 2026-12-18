import type { SocialPlatform } from '../../types';
import { facebookConnectionService } from './facebook';
import { instagramConnectionService } from './instagram';
import { linkedinConnectionService } from './linkedin';
import { pinterestConnectionService } from './pinterest';
import { snapchatConnectionService } from './snapchat';
import { telegramConnectionService } from './telegram';
import { whatsappConnectionService } from './whatsapp';
import { xConnectionService } from './x';
import { youtubeConnectionService } from './youtube';
import type { SocialConnectionService } from './types';

export const PLATFORM_CONNECTION_SERVICES: Record<SocialPlatform, SocialConnectionService> = {
  instagram: instagramConnectionService,
  facebook: facebookConnectionService,
  whatsapp: whatsappConnectionService,
  linkedin: linkedinConnectionService,
  x: xConnectionService,
  youtube: youtubeConnectionService,
  telegram: telegramConnectionService,
  snapchat: snapchatConnectionService,
  pinterest: pinterestConnectionService,
};

export { BACKEND_PENDING_MESSAGE } from './createOAuthConnectionService';
export { telegramConnectionService } from './telegram';
export { whatsappConnectionService } from './whatsapp';
export { pinterestConnectionService, type PinterestBoard } from './pinterest';
export type {
  AuthorizationStartResult,
  ConnectionStatus,
  ConnectionStatusResult,
  SocialConnectionService,
} from './types';
