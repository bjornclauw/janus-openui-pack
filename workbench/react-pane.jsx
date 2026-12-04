import React from "react";
import { createRoot } from "react-dom/client";
import { Renderer } from "@openuidev/react-lang";
import { openuiLibrary } from "@openuidev/react-ui/genui-lib";
import "@openuidev/react-ui/index.css";
import "./react-pane.css";

const root = createRoot(document.getElementById("root"));
const log = { actions: [], state: [] };

function postLog() {
  window.parent.postMessage({ type: "log", pane: "react", data: log }, "*");
}

class Boundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error) {
    console.error(error);
  }

  render() {
    if (this.state.error) {
      return React.createElement("pre", { className: "pane-error" }, String(this.state.error));
    }
    return this.props.children;
  }
}

function showErrors(errors) {
  const element = document.getElementById("errors");
  if (!element) return;
  const messages = (errors || []).map(error => error && (error.message || String(error))).filter(Boolean);
  element.hidden = messages.length === 0;
  element.textContent = messages.join("\n");
}

function render(program) {
  log.actions.length = 0;
  log.state.length = 0;
  showErrors([]);
  root.render(
    React.createElement(
      Boundary,
      null,
      React.createElement(Renderer, {
        response: program,
        library: openuiLibrary,
        onAction: event => {
          log.actions.push(event);
          postLog();
        },
        onStateUpdate: state => {
          log.state.push(state);
          postLog();
        },
        onError: errors => {
          console.warn("OpenUI parse errors", errors);
          showErrors(errors);
        }
      })
    )
  );
  postLog();
}

window.addEventListener("message", event => {
  const message = event.data || {};
  if (message.type === "render") render(message.program);
  if (message.type === "theme") document.documentElement.dataset.theme = message.theme;
  if (message.type === "guide") document.documentElement.dataset.guide = message.enabled ? "true" : "false";
});

window.parent.postMessage({ type: "ready", pane: "react" }, "*");
