import { describe, expect, it } from "vitest";
import { uzrasti } from "./skola";

describe("uzrasti", () => {
  it("godišta prate sezonu i pomaknu se u kolovozu", () => {
    const prosinac2026 = uzrasti(Date.UTC(2026, 11, 8));
    expect(prosinac2026[0]).toEqual({ ime: "Zagići", godista: [2018, 2019] });
    expect(prosinac2026.at(-1)).toEqual({ ime: "Juniori", godista: [2008, 2009] });

    expect(uzrasti(Date.UTC(2027, 6, 15))[0].godista).toEqual([2018, 2019]);
    expect(uzrasti(Date.UTC(2027, 8, 1))[0].godista).toEqual([2019, 2020]);
  });
});
