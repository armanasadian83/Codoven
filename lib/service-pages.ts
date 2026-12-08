import type { ServiceId } from "./discovery";
import type { ServicePageContent } from "./service-page-types";
import { coreServicePages } from "./service-content-core";
import { channelServicePages } from "./service-content-channels";

export const servicePages: Record<ServiceId, ServicePageContent> = {
  ...coreServicePages,
  ...channelServicePages,
};
