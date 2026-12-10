import { queryItems } from "/js/wix/items.js";

var root = document.getElementById("answers-root");
var more = document.getElementById("more");
var PAGE = 20;
var shown = 0;

function esc(s) {
  return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function paras(s) {
  return String(s || "").trim().split(/\n\s*\n/).map(function (p) {
    return "<p>" + esc(p).replace(/\n/g, "<br>") + "</p>";
  }).join("");
}
function card(it) {
  var who = esc(it.name || "Someone") + (it.city ? " from " + esc(it.city) : "") + " asks:";
  return "<article class=\"qa\">" +
    "<p class=\"qa-who\">" + who + "</p>" +
    "<div class=\"qa-q\">" + paras(it.question) + "</div>" +
    (it.answer ? "<div class=\"qa-a\"><p class=\"qa-label\">Goose says:</p>" + paras(it.answer) + "</div>" : "") +
    "</article>";
}

function load() {
  more.disabled = true;
  queryItems("Answers", { sort: [{ field: "_createdDate", direction: "desc" }], limit: PAGE, skip: shown })
    .then(function (page) {
      var items = page.items.filter(function (it) { return it.question; });
      if (shown === 0) {
        root.innerHTML = items.length ? "" : "<p class=\"empty\">No answers up yet. Be the first to ask!</p>";
      }
      root.insertAdjacentHTML("beforeend", items.map(card).join(""));
      shown += page.items.length;
      more.hidden = !page.hasNext;
      more.disabled = false;
    })
    .catch(function () {
      if (shown === 0) root.innerHTML = "<p class=\"err\">Sorry, the answers couldn't load. Please try again in a moment.</p>";
      more.disabled = false;
    });
}

more.addEventListener("click", load);
load();
