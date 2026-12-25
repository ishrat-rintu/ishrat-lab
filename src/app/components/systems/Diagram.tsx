"use client";

import { useState, type KeyboardEvent } from "react";
import {
  EDGES,
  FLOWS,
  NODES,
  ROLES,
  VIEW,
  stepsFor,
  type EdgeId,
  type FlowId,
  type Hop,
  type Layout,
  type NodeId,
  type Role,
  type SystemNode,
} from "./model";
import styles from "./systems.module.css";

/** An interactive floor plan of a web application: pick a flow, follow it. */
export default function Diagram() {
  const [flow, setFlow] = useState<FlowId>("sign-in");
  const [role, setRole] = useState<Role>("admin");
  const [step, setStep] = useState<number | null>(null);
  const [selected, setSelected] = useState<NodeId | null>(null);
  const [replicas, setReplicas] = useState(false);

  const steps = stepsFor(flow, role);
  const shown = step === null ? steps : steps.slice(step, step + 1);
  const chosenNode = NODES.find((node) => node.id === selected);

  // Which connections are lit: a part's own, or those of the steps on show.
  const active = new Map<EdgeId, Hop>();
  if (selected) {
    for (const edge of EDGES) if (edge.ends.includes(selected)) active.set(edge.id, { edge: edge.id });
  } else {
    for (const hop of shown.flatMap((s) => s.hops)) if (!active.has(hop.edge)) active.set(hop.edge, hop);
  }
  const lit = new Set<NodeId>(EDGES.filter((edge) => active.has(edge.id)).flatMap((edge) => edge.ends));
  if (selected) lit.add(selected);
  const refused = selected ? undefined : shown.find((s) => s.refusedAt)?.refusedAt;

  const chooseFlow = (next: FlowId) => {
    setFlow(next);
    setStep(null);
    setSelected(null);
  };

  const onTabKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const move = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!move) return;
    event.preventDefault();
    const index = FLOWS.findIndex((item) => item.id === flow);
    const next = FLOWS[(index + move + FLOWS.length) % FLOWS.length];
    chooseFlow(next.id);
    document.getElementById(`flow-${next.id}`)?.focus();
  };

  const toggle = (id: NodeId) => setSelected((current) => (current === id ? null : id));

  const part = (node: SystemNode, layout: Layout) => {
    const [x, y, w, h] = node[layout];
    const database = node.id === "database";
    const button = (
      <g
        role="button"
        tabIndex={0}
        aria-pressed={selected === node.id}
        aria-label={`${node.name}: show what it does`}
        className={styles.node}
        data-on={lit.has(node.id) || undefined}
        onClick={() => toggle(node.id)}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            toggle(node.id);
          }
        }}
      >
        <rect x={x} y={y} width={w} height={h} rx="3" />
        <text x={x + w * (database ? 0.23 : 0.5)} y={y + h * (database ? 0.17 : 0.5)}>
          {node.name}
        </text>
        {refused === node.id ? (
          <g className={styles.refused}>
            <rect x={x + w - 34} y={y - 13} width="44" height="26" rx="2" />
            <text x={x + w - 12} y={y}>
              403
            </text>
          </g>
        ) : null}
      </g>
    );
    // The tables sit beside the button, not in it, so its name matches its label.
    return (
      <g key={node.id}>
        {button}
        {database ? <Tables box={node[layout]} lit={lit.has(node.id)} /> : null}
      </g>
    );
  };

  const drawing = (layout: Layout) => {
    const api = NODES.find((node) => node.id === "api")![layout];
    const [x, y, w, h] = api;
    const offset = layout === "wide" ? 9 : 7;
    return (
      <svg viewBox={VIEW[layout]} className={styles[layout]} role="group" aria-label="Architecture diagram">
        <defs>
          <marker id={`arrow-${layout}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto-start-reverse">
            <path d="M0 0 10 5 0 10z" className={styles.arrow} />
          </marker>
        </defs>

        {EDGES.map((edge) => (
          <path key={edge.id} d={edge[layout]} className={styles.edge} />
        ))}
        {EDGES.map((edge) => {
          const hop = active.get(edge.id);
          if (!hop) return null;
          const arrow = `url(#arrow-${layout})`;
          return (
            <path
              key={edge.id}
              d={edge[layout]}
              className={styles.flow}
              data-back={hop.back || undefined}
              markerEnd={selected || hop.back ? undefined : arrow}
              markerStart={!selected && hop.back ? arrow : undefined}
            />
          );
        })}

        {replicas ? (
          <g className={styles.replicas}>
            <rect x={x + offset * 2} y={y - offset * 2} width={w} height={h} rx="3" />
            <rect x={x + offset} y={y - offset} width={w} height={h} rx="3" />
            {layout === "wide" ? (
              <>
                <rect x="180" y="232" width="12" height="96" className={styles.balancer} />
                <text x="186" y="348">Load balancer</text>
              </>
            ) : (
              <>
                <rect x="125" y="70" width="110" height="8" className={styles.balancer} />
                <text x="290" y="74">Load balancer</text>
              </>
            )}
          </g>
        ) : null}

        {NODES.map((node) => part(node, layout))}
      </svg>
    );
  };

  return (
    <div className={styles.system}>
      <div className={styles.tabs} role="tablist" aria-label="Flows" onKeyDown={onTabKey}>
        {FLOWS.map((item) => (
          <button
            key={item.id}
            id={`flow-${item.id}`}
            type="button"
            role="tab"
            aria-selected={flow === item.id}
            aria-controls="flow-panel"
            tabIndex={flow === item.id ? 0 : -1}
            onClick={() => chooseFlow(item.id)}
          >
            {item.name}
          </button>
        ))}
      </div>

      <div className={styles.controls}>
        {flow === "role" ? (
          <fieldset className={styles.roles}>
            <legend>Signed in as</legend>
            {ROLES.map((item) => (
              <label key={item.id}>
                <input
                  type="radio"
                  name="role"
                  checked={role === item.id}
                  onChange={() => {
                    setRole(item.id);
                    setStep(null);
                    setSelected(null);
                  }}
                />
                <span>{item.name}</span>
              </label>
            ))}
          </fieldset>
        ) : null}
        <label className={styles.switch}>
          <input type="checkbox" checked={replicas} onChange={(event) => setReplicas(event.target.checked)} />
          Run three API instances
        </label>
      </div>

      <div className={styles.grid}>
        <div className={styles.plan} data-quiet>
          {drawing("wide")}
          {drawing("narrow")}
          <p className="note">An illustrative concept of how such parts connect, not one production system.</p>
        </div>

        <div id="flow-panel" role="tabpanel" aria-labelledby={`flow-${flow}`} className={styles.panel}>
          {chosenNode ? (
            <div aria-live="polite">
              <h3>{chosenNode.name}</h3>
              <p>{chosenNode.about}</p>
              <button type="button" className="link" onClick={() => setSelected(null)}>
                Back to the flow
              </button>
            </div>
          ) : (
            <>
              <ol className={styles.steps}>
                {steps.map((item, index) => (
                  <li key={item.text}>
                    <button type="button" aria-pressed={step === index} onClick={() => setStep(step === index ? null : index)}>
                      {item.text}
                    </button>
                  </li>
                ))}
              </ol>
              <p className="note">Choose a step to follow it alone, or a part of the diagram to see what it does.</p>
            </>
          )}
          {replicas ? (
            <p className={styles.aside}>
              The token carries the session, so any instance can answer. Sockets would also need a shared message bus.
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/** The tables drawn inside the database node; the first is the one the rest point to. */
const TABLES = ["users", "roles", "records", "payments"] as const;

/** The database drawn with the tables a request touches and how they relate. */
function Tables({ box: [x, y, w, h], lit }: { box: readonly [number, number, number, number]; lit: boolean }) {
  const table = (left: number, top: number, width: number) => ({ x: x + w * left, y: y + h * top, width: w * width, height: 28 });
  const users = table(0.06, 0.47, 0.34);
  const others = [0.25, 0.5, 0.75].map((top, i) => ({ name: TABLES[i + 1], ...table(0.56, top, 0.38) }));

  return (
    <g className={styles.tables} data-on={lit || undefined} role="img" aria-label={`Tables: ${TABLES.join(", ")}`}>
      {others.map((other) => (
        <path key={other.name} d={`M${users.x + users.width} ${users.y + 14}L${other.x} ${other.y + 14}`} />
      ))}
      {[{ name: TABLES[0], ...users }, ...others].map((item) => (
        <g key={item.name}>
          <rect x={item.x} y={item.y} width={item.width} height={item.height} />
          <text x={item.x + item.width / 2} y={item.y + 14}>
            {item.name}
          </text>
        </g>
      ))}
    </g>
  );
}
