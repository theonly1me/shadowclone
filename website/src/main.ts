import { cutHeadings } from "@shadowclone/design";
import { mountHero } from "./hero";
import { bindCopyButtons } from "./scripts/copy";

const ignore = () => undefined;

cutHeadings();
bindCopyButtons();
mountHero().catch(ignore);
