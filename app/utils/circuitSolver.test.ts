import { describe, expect, it } from "vitest";

import type { PhysicsItem, Wire } from "../types/circuit.types";
import { solveCircuitNodal } from "./circuitSolver";

const item = (id: string, type: string, props: Record<string, number> = {}): PhysicsItem => ({
  id,
  type,
  x: 0,
  y: 0,
  props,
});

const wire = (
  id: string,
  fromItem: string,
  fromTerminal: string,
  toItem: string,
  toTerminal: string,
): Wire => ({
  id,
  from: { itemId: fromItem, terminal: fromTerminal },
  to: { itemId: toItem, terminal: toTerminal },
});

describe("solveCircuitNodal", () => {
  it("returns an empty circuit as-is", () => {
    expect(solveCircuitNodal([], [])).toEqual([]);
  });

  it("computes the current in a simple series loop", () => {
    const items = [
      item("b1", "battery", { voltage: 10 }),
      item("r1", "resistor", { resistance: 5 }),
      item("a1", "ammeter", { internalResistance: 0.01 }),
    ];
    const wires = [
      wire("w1", "b1", "positive", "r1", "left"),
      wire("w2", "r1", "right", "a1", "in"),
      wire("w3", "a1", "out", "b1", "negative"),
    ];

    const ammeter = solveCircuitNodal(items, wires).find((i) => i.id === "a1")!;
    expect(ammeter.props.current).toBeCloseTo(10 / 5.01, 3);
  });

  it("measures the voltage across a resistor", () => {
    const items = [
      item("b1", "battery", { voltage: 10 }),
      item("r1", "resistor", { resistance: 5 }),
      item("v1", "voltmeter", { internalResistance: 1e6 }),
    ];
    const wires = [
      wire("w1", "b1", "positive", "r1", "left"),
      wire("w2", "r1", "right", "b1", "negative"),
      wire("w3", "v1", "positive", "r1", "left"),
      wire("w4", "v1", "negative", "r1", "right"),
    ];

    const voltmeter = solveCircuitNodal(items, wires).find((i) => i.id === "v1")!;
    expect(voltmeter.props.voltage).toBeCloseTo(10, 3);
  });

  it("leaves unwired components unchanged", () => {
    const items = [item("b1", "battery", { voltage: 10 }), item("r1", "resistor", { resistance: 5 })];
    expect(solveCircuitNodal(items, [])).toEqual(items);
  });
});
