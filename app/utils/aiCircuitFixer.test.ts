import { describe, expect, it } from "vitest";

import type { PhysicsItem, Wire } from "../types/circuit.types";
import { fixVoltmeterConnection } from "./aiCircuitFixer";

const item = (id: string, type: string): PhysicsItem => ({
  id,
  type,
  x: 0,
  y: 0,
  props: {},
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

const voltmeter = item("v1", "voltmeter");
const oldVoltmeterWire = wire("old", "v1", "positive", "r1", "left");
const keptWire = wire("keep", "r1", "right", "g1", "positive");

describe("fixVoltmeterConnection", () => {
  it("removes the voltmeter's old wires but keeps the rest", () => {
    const out = fixVoltmeterConnection(
      voltmeter,
      [voltmeter, item("r1", "resistor")],
      [oldVoltmeterWire, keptWire],
    );
    expect(out).toEqual([keptWire]);
  });

  it("wires a lone galvanometer across its own terminals", () => {
    const out = fixVoltmeterConnection(
      voltmeter,
      [voltmeter, item("g1", "galvanometer")],
      [oldVoltmeterWire],
    );

    expect(out).toHaveLength(2);
    expect(out.map((w) => w.to)).toEqual([
      { itemId: "g1", terminal: "positive" },
      { itemId: "g1", terminal: "negative" },
    ]);
  });

  it("uses the rheostat in the alternative setup when one is present", () => {
    const out = fixVoltmeterConnection(
      voltmeter,
      [voltmeter, item("g1", "galvanometer"), item("rh1", "rheostat")],
      [oldVoltmeterWire, keptWire],
    );

    expect(out).toHaveLength(3);
    expect(out).toContainEqual(keptWire);
    const added = out.filter((w) => w.id.startsWith("wire-fix-"));
    expect(added.map((w) => w.to)).toEqual([
      { itemId: "g1", terminal: "positive" },
      { itemId: "rh1", terminal: "B" },
    ]);
  });

  it("connects across a galvanometer and resistance box when both exist", () => {
    const out = fixVoltmeterConnection(
      voltmeter,
      [voltmeter, item("g1", "galvanometer"), item("rb1", "resistance_box")],
      [oldVoltmeterWire],
    );

    expect(out).toHaveLength(2);
    expect(out.map((w) => w.to.itemId)).toEqual(["g1", "rb1"]);
  });
});
