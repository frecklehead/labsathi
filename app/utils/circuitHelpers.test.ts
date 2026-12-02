import { describe, expect, it } from "vitest";

import type { PhysicsItem, Wire } from "../types/circuit.types";
import {
  findConnectedComponent,
  findDirectlyConnectedItems,
  getAllTerminals,
  getTerminals,
  isCircuitProperlyWired,
  isTerminalConnected,
} from "./circuitHelpers";

const item = (id: string, type: string): PhysicsItem => ({
  id,
  type,
  x: 10,
  y: 20,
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

describe("getTerminals", () => {
  it("places battery terminals at the documented offsets", () => {
    const [positive, negative] = getTerminals(item("b1", "battery"));

    expect(positive).toMatchObject({
      id: "b1-positive",
      itemId: "b1",
      name: "positive",
      x: 74,
      y: 27,
    });
    expect(negative).toMatchObject({
      id: "b1-negative",
      name: "negative",
      x: 74,
      y: 113,
    });
  });

  it("returns no terminals for an unknown component type", () => {
    expect(getTerminals(item("x1", "mystery"))).toEqual([]);
  });

  it("flattens the terminals of every item", () => {
    expect(getAllTerminals([item("b1", "battery"), item("r1", "resistor")])).toHaveLength(4);
  });
});

describe("isCircuitProperlyWired", () => {
  it("rejects an empty workbench", () => {
    expect(isCircuitProperlyWired([], [])).toBe(false);
  });

  it("needs a battery, a meter, and at least two wires", () => {
    const battery = item("b1", "battery");
    const galvanometer = item("g1", "galvanometer");
    const wires = [wire("w1", "b1", "positive", "g1", "positive")];

    expect(isCircuitProperlyWired([battery, galvanometer], wires)).toBe(false);
    expect(
      isCircuitProperlyWired(
        [battery, galvanometer],
        [...wires, wire("w2", "g1", "negative", "b1", "negative")],
      ),
    ).toBe(true);
  });

  it("accepts an ammeter instead of a galvanometer", () => {
    const wires = [
      wire("w1", "b1", "positive", "a1", "in"),
      wire("w2", "a1", "out", "b1", "negative"),
    ];
    expect(isCircuitProperlyWired([item("b1", "battery"), item("a1", "ammeter")], wires)).toBe(
      true,
    );
  });
});

describe("isTerminalConnected", () => {
  const w = wire("w1", "a1", "left", "b1", "right");

  it("matches both ends of the wire", () => {
    expect(
      isTerminalConnected(w, { id: "a1-left", itemId: "a1", name: "left", x: 0, y: 0 }),
    ).toBe(true);
    expect(
      isTerminalConnected(w, { id: "b1-right", itemId: "b1", name: "right", x: 0, y: 0 }),
    ).toBe(true);
  });

  it("does not match the other terminals", () => {
    expect(
      isTerminalConnected(w, { id: "a1-right", itemId: "a1", name: "right", x: 0, y: 0 }),
    ).toBe(false);
  });
});

describe("findConnectedComponent", () => {
  const a = item("a1", "resistor");
  const b = item("b1", "galvanometer");
  const c = item("c1", "battery");
  const w = wire("w1", "a1", "right", "b1", "positive");

  it("returns the item on the other side of the wire", () => {
    expect(findConnectedComponent(w, a, [a, b, c])?.id).toBe("b1");
    expect(findConnectedComponent(w, b, [a, b, c])?.id).toBe("a1");
  });

  it("returns null when the excluded item is not on the wire", () => {
    expect(findConnectedComponent(w, c, [a, b, c])).toBeNull();
  });
});

describe("findDirectlyConnectedItems", () => {
  const a = item("a1", "battery");
  const b = item("b1", "resistor");
  const c = item("c1", "ammeter");
  const wires = [
    wire("w1", "a1", "positive", "b1", "left"),
    wire("w2", "a1", "negative", "c1", "in"),
    wire("w3", "a1", "positive", "b1", "left"),
  ];

  it("collects each partner once", () => {
    expect(findDirectlyConnectedItems(a, wires, item("z1", "voltmeter"), [a, b, c])).toEqual([
      b,
      c,
    ]);
  });

  it("skips the excluded item", () => {
    expect(findDirectlyConnectedItems(a, wires, c, [a, b, c])).toEqual([b]);
  });
});
