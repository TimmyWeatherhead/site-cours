/**
 * The global settings of config/site.json, for the code of the browser. The
 * publication has already refused an invalid file (tools/build-content.ts),
 * so the defaults are only a safety net here.
 */
import siteJson from '../../../config/site.json'
import { parseSiteConfig, type SiteConfig } from '../siteConfig.ts'

export const SITE_SETTINGS: SiteConfig = parseSiteConfig(siteJson).config
