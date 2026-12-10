import { createFormStore, FORM_ERROR } from "/js/wix/form-store.js";

var root = document.getElementById("form-root");
var store = createFormStore({ formId: "2d6d4477-5701-4021-96ee-3ef584a44656" });
var built = false;

function esc(s) {
  return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function inputType(c) {
  return { email: "email", url: "url", phone: "tel", number: "number", date: "date", time: "time", datetime: "datetime-local" }[c] || "text";
}
function control(f, v) {
  var common = ' id="' + esc(f.target) + '" name="' + esc(f.target) + '"' +
    (f.placeholder ? ' placeholder="' + esc(f.placeholder) + '"' : "") +
    (f.required ? " required" : "") + (f.readOnly ? " disabled" : "") +
    (f.validation && f.validation.maxLength ? ' maxlength="' + f.validation.maxLength + '"' : "") +
    ' aria-describedby="err-' + esc(f.target) + '"';
  if (f.control === "textarea") return "<textarea rows=\"6\"" + common + ">" + esc(v || "") + "</textarea>";
  if (f.control === "select") {
    return "<select" + common + "><option value=\"\">Choose…</option>" + (f.choices || []).map(function (c) {
      return "<option value=\"" + esc(c.value) + "\"" + (v === c.value ? " selected" : "") + ">" + esc(c.label) + "</option>";
    }).join("") + "</select>";
  }
  if (f.control === "checkbox") return "<input type=\"checkbox\"" + common + (v === true ? " checked" : "") + ">";
  if (f.control === "file") {
    var accept = (f.validation && f.validation.accept) || "image/*";
    var many = f.validation && f.validation.fileLimit > 1;
    return "<span class=\"file-pick\"><input type=\"file\" id=\"" + esc(f.target) + "\" name=\"" + esc(f.target) + "\" accept=\"" + esc(accept) + "\"" + (many ? " multiple" : "") +
      " aria-describedby=\"err-" + esc(f.target) + "\"><span class=\"file-btn\" aria-hidden=\"true\">" + esc(f.buttonText || "Attach a photo") + "</span>" +
      "<span class=\"file-name\" id=\"fn-" + esc(f.target) + "\">No photo chosen</span></span>";
  }
  return "<input type=\"" + inputType(f.control) + "\"" + common + " value=\"" + esc(v || "") + "\">";
}

function build(s) {
  var html = "<form id=\"ask-form\" novalidate>";
  s.form.fields.forEach(function (f) {
    html += "<div class=\"field\">";
    if (f.control !== "checkbox") html += "<label for=\"" + esc(f.target) + "\"" + (f.showLabel === false ? " class=\"sr\"" : "") + ">" + esc(f.label) + (f.required ? " <span aria-hidden=\"true\">*</span>" : "") + "</label>";
    html += control(f, s.values[f.target]);
    if (f.control === "checkbox") html += "<label for=\"" + esc(f.target) + "\">" + esc(f.label) + "</label>";
    if (f.description) html += "<p class=\"help\">" + esc(f.description) + "</p>";
    html += "<p class=\"err\" id=\"err-" + esc(f.target) + "\" role=\"alert\"></p></div>";
  });
  html += "<p class=\"err form-err\" role=\"alert\"></p>";
  html += "<button type=\"submit\" class=\"btn\">" + esc(s.form.submitText || "Send to Goose") + "</button></form>";
  root.innerHTML = html;
  var formEl = document.getElementById("ask-form");
  function pickFiles(el) {
    var list = Array.from(el.files || []);
    store.setValue(el.name, list);
    var fn = document.getElementById("fn-" + el.name);
    if (fn) fn.textContent = list.length ? list.map(function (x) { return x.name; }).join(", ") : "No photo chosen";
  }
  formEl.addEventListener("input", function (e) {
    if (!e.target.name) return;
    if (e.target.type === "file") { pickFiles(e.target); return; }
    store.setValue(e.target.name, e.target.type === "checkbox" ? e.target.checked : e.target.value);
  });
  formEl.addEventListener("change", function (e) {
    if (e.target.name && e.target.type === "file") pickFiles(e.target);
  });
  formEl.addEventListener("focusout", function (e) { if (e.target.name) store.validate(e.target.name); });
  formEl.addEventListener("submit", function (e) { store.submit(e); });
  built = true;
}

function render(s) {
  if (s.outcome) {
    if (s.outcome.url) { if (s.outcome.newTab) window.open(s.outcome.url, "_blank"); else location.href = s.outcome.url; return; }
    var msg = s.outcome.message || "Got it! Your question is with Goose now.";
    root.innerHTML = "<div class=\"thanks\"><h3>Thank you!</h3>" + msg.split("\n").map(function (l) { return "<p>" + esc(l) + "</p>"; }).join("") +
      "<button type=\"button\" class=\"btn ghost\" id=\"again\">Ask another question</button></div>";
    document.getElementById("again").addEventListener("click", function () { built = false; store.reset(); render(store.getState()); });
    return;
  }
  if (!s.form) {
    root.innerHTML = s.errors[FORM_ERROR]
      ? "<p class=\"err\">Sorry, the form couldn't load. Please try again in a moment.</p>"
      : "<p class=\"loading\">Loading the form…</p>";
    built = false;
    return;
  }
  if (s.closed) {
    root.innerHTML = "<p class=\"closed\">" + esc(s.form.disabledMessage || "Goose isn't taking questions right now. Check back soon!") + "</p>";
    built = false;
    return;
  }
  if (!built || !document.getElementById("ask-form")) build(s);
  s.form.fields.forEach(function (f) {
    var el = document.getElementById(f.target);
    var errEl = document.getElementById("err-" + f.target);
    var err = s.errors[f.target];
    if (el) { if (err) el.setAttribute("aria-invalid", "true"); else el.removeAttribute("aria-invalid"); }
    if (errEl) errEl.textContent = err || "";
  });
  var fe = root.querySelector(".form-err");
  if (fe) fe.textContent = s.errors[FORM_ERROR] || "";
  var btn = root.querySelector("button[type=submit]");
  if (btn) { btn.disabled = !!s.loading; btn.setAttribute("aria-busy", s.loading ? "true" : "false"); btn.textContent = s.loading ? "Sending…" : (s.form.submitText || "Send to Goose"); }
}

store.subscribe(render);
render(store.getState());
store.start();
