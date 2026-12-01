import { learning } from "../data/learning.js";
import { toggle } from "./parts.js";

function modelBlock() {
  const options = learning.models.map((model) => `<option${model.id === learning.model ? " selected" : ""} value="${model.id}">${model.label}</option>`).join("");
  return `
    <section class="setting-block">
      <div>
        <h3>Learning model</h3>
        <p class="muted">Shadowclone uses this model to learn from your sessions in the background and to name your build. It uses the login that your agent already has.</p>
      </div>
      <label class="field">Model<select data-setting="model">${options}</select></label>
    </section>`;
}

function voiceBlock() {
  const action = learning.voice.consent
    ? `<button data-action="note" data-note="In the product, shadowclone reads your recent pull requests and review comments again and updates this description.">Describe my voice again</button>`
    : "";
  return `
    <section class="setting-block">
      <div>
        <h3>Your writing voice</h3>
        <p class="muted">Shadowclone reads your pull requests, review comments, and commit messages through your <code>gh</code> login. It keeps only a short description of how you write, never your text.</p>
      </div>
      <div class="setting-row"><span>Read my GitHub writing</span>${toggle({ id: "voice-consent", on: learning.voice.consent, label: "Read my GitHub writing" })}</div>
      ${learning.voice.consent ? `<blockquote class="voice">${learning.voice.description}</blockquote>` : ""}
      ${action}
    </section>`;
}

function foldersBlock() {
  const rows = learning.folders
    .map((folder) => `<li><code>${folder.path}</code><span class="muted">${folder.detail}</span>${folder.read ? `<span class="tag">Read</span>` : `<button class="button-outline" data-action="read-folder" data-path="${folder.path}">Read this folder</button>`}</li>`)
    .join("");
  return `
    <section class="setting-block">
      <div>
        <h3>Skill folders</h3>
        <p class="muted">The skill tree shows the built-in skills. Let shadowclone read a folder to add your own skills to the tree.</p>
      </div>
      <ul class="rows folder-rows">${rows}</ul>
    </section>`;
}

export function learningSection() {
  return `
    <p class="lead">How shadowclone learns how you work. Your agents set this up. Change it here at any time.</p>
    ${modelBlock()}
    ${voiceBlock()}
    ${foldersBlock()}`;
}
