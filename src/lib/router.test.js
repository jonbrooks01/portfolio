import route from "../data/route.json";
import { clock, runDay, statusAt } from "./router";

test("matches the Python program at the planned speed", () => {
  const day = runDay();
  expect(day.miles).toBeCloseTo(123.3, 5);
  day.trucks.forEach((truck, i) => {
    expect(truck.miles).toBeCloseTo(route.trucks[i].miles, 5);
    expect(truck.departs).toBeCloseTo(route.trucks[i].departs, 2);
    expect(truck.returns).toBeCloseTo(route.trucks[i].returns, 2);
  });
  day.packages.forEach((p, i) => expect(p.delivered).toBeCloseTo(route.packages[i].delivered, 2));
  expect(day.late).toEqual([]);
});

// Expected values come from running the Python program at each speed.
test.each([
  [12.4, true, 123.3, []],
  [12.4, false, 123.3, []],
  [12.3, true, 131.0, []],
  [12.3, false, 123.3, [31]],
  [11, true, 130.5, [13]],
  [11, false, 123.3, [31]],
  [10, true, 132.8, [13, 30, 37]],
  [10, false, 123.3, [31]],
])("matches the Python program at %s mph, deadline check %s", (mph, checkDeadlines, miles, late) => {
  const day = runDay({ mph, checkDeadlines });
  expect(day.miles).toBeCloseTo(miles, 5);
  expect(day.late.map((p) => p.id)).toEqual(late);
});

test("reports a package's status through the day", () => {
  const six = runDay().packages.find((p) => p.id === 6);
  expect(statusAt(six, 500)).toBe("Delayed flight");
  expect(statusAt(six, 545)).toBe("On the truck");
  expect(statusAt(six, 700)).toBe("Delivered");
});

test("formats times", () => {
  expect(clock(480)).toBe("8:00 AM");
  expect(clock(785.5)).toBe("1:05 PM");
});
