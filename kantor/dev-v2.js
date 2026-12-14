const fs = require("node:fs");
const path = require("node:path");

process.env.KANTOR_PORT ||= "4324";
process.env.PREVIEW_PORT ||= "4321";
const localWhisper = path.resolve(__dirname, "../.ykantor-models/whisper/Release/whisper-cli.exe");
if (process.platform === "win32" && fs.existsSync(localWhisper)) process.env.YKANTOR_WHISPER ||= localWhisper;

require("./server");
