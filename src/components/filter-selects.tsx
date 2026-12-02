"use client";

import type { ChangeEvent } from "react";
import { CATEGORIES } from "@/data/categories";
import { PlaceOptions } from "./place-options";

/** Applies on change; the surrounding form still works as a plain GET without JavaScript. */
export function FilterSelects({ category, place }: { category?: string; place?: string }) {
  const submit = (event: ChangeEvent<HTMLSelectElement>) =>
    event.currentTarget.form?.requestSubmit();

  return (
    <>
      <div>
        <label htmlFor="category" className="sr-only">
          Category
        </label>
        <select
          id="category"
          name="category"
          defaultValue={category ?? ""}
          onChange={submit}
          className="field"
        >
          <option value="">Any category</option>
          {Object.entries(CATEGORIES).map(([key, { label }]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="place" className="sr-only">
          Place
        </label>
        <select
          id="place"
          name="place"
          defaultValue={place ?? ""}
          onChange={submit}
          className="field"
        >
          <option value="">Anywhere</option>
          <PlaceOptions />
        </select>
      </div>
    </>
  );
}
