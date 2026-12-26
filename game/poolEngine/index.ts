import { POOL_CONSTANTS_SRC } from './constants';
import { POOL_SPIN_SRC } from './spin';
import { POOL_PHYSICS_SRC } from './physics';
import { POOL_RULES_SRC } from './rules';
import { POOL_BOT_SRC } from './bot';
import { POOL_SHAPES_SRC } from './shapes';
import { POOL_TABLE_SRC } from './table';
import { POOL_BALLS_SRC } from './balls';
import { POOL_AIM_SRC } from './aim';
import { POOL_RENDER_SRC } from './render';
import { POOL_LEVELS_SRC } from './levels';
import { POOL_CONTROLLER_SRC } from './controller';
import { POOL_BRIDGE_SRC } from './bridge';

// ORDER MATTERS: each chunk may use names from the chunks above it.
export const POOL_ENGINE_SOURCE = [
  POOL_CONSTANTS_SRC,
  POOL_SPIN_SRC,
  POOL_PHYSICS_SRC,
  POOL_RULES_SRC,
  POOL_BOT_SRC,
  POOL_SHAPES_SRC,
  POOL_TABLE_SRC,
  POOL_BALLS_SRC,
  POOL_AIM_SRC,
  POOL_RENDER_SRC,
  POOL_LEVELS_SRC,
  POOL_CONTROLLER_SRC,
  POOL_BRIDGE_SRC,
].join('\n');

/** Full HTML page for the WebView. No CDN and no external files: pool needs only the browser canvas. */
export function buildPoolEngineHtml(): string {
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />
<style>
  html, body { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; background: #0d1b2a; touch-action: none; -webkit-user-select: none; user-select: none; }
  #pool-host { position: fixed; top: 0; left: 0; right: 0; bottom: 0; }
  #pool-host canvas { display: block; width: 100%; height: 100%; }
</style>
</head>
<body>
<div id="pool-host"></div>
<script>
(function () {
"use strict";
${POOL_ENGINE_SOURCE}
})();
</script>
</body>
</html>`;
}

export const POOL_ENGINE_HTML = buildPoolEngineHtml();