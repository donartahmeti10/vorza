import React, { useState } from "react";
import { Button, AutoComplete, Select, Input } from "antd";
const models = {
  Volkswagen: ["Golf", "Passat", "Polo", "Tiguan", "Touran", "Touareg"],
  Audi: ["A3", "A4", "A5", "A6", "Q3", "Q5", "Q7"],
  BMW: ["Seria 1", "Seria 3", "Seria 5", "X1", "X3", "X5"],
  "Mercedes-Benz": ["A-Class", "C-Class", "E-Class", "GLC", "GLE"],
  Škoda: ["Octavia", "Fabia", "Superb"],
  Ford: ["Fiesta", "Focus", "Mondeo"],
  Opel: ["Astra", "Corsa"],
  Renault: ["Clio", "Megane"],
  Toyota: ["Corolla", "Yaris", "RAV4"],
};
const options = (a) => a.map((value) => ({ value, label: value }));
const normal = (s) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[^a-z0-9]/g, "");
export default function Garage({ vehicle, save }) {
  const [make, setMake] = useState(vehicle[0] || ""),
    [model, setModel] = useState(vehicle[1] || ""),
    [year, setYear] = useState(vehicle[2]),
    [engine, setEngine] = useState(vehicle[3] || "");
  return (
    <div className="stack">
      <p>
        Ruaje veturën për ta përfshirë në porosi. Përshtatja e pjesëve kërkon
        verifikim.
      </p>
      <AutoComplete
        aria-label="Marka"
        options={options(Object.keys(models))}
        filterOption={(q, o) => normal(o.value).includes(normal(q))}
        value={make}
        onChange={(v) => {
          setMake(v);
          setModel("");
        }}
        placeholder="Marka"
      />
      <AutoComplete
        aria-label="Modeli"
        options={options(Object.hasOwn(models, make) ? models[make] : [])}
        filterOption={(q, o) => normal(o.value).includes(normal(q))}
        value={model}
        onChange={setModel}
        placeholder="Modeli"
      />
      <Select
        aria-label="Viti"
        showSearch
        placeholder="Viti"
        options={options(
          Array.from(
            { length: new Date().getFullYear() - 1949 },
            (_, i) => new Date().getFullYear() - i,
          ),
        )}
        value={year}
        onChange={setYear}
      />
      <Input
        placeholder="Motori, p.sh. 2.0 TDI"
        maxLength={24}
        value={engine}
        onChange={(e) => setEngine(e.target.value)}
      />
      <Button
        type="primary"
        disabled={
          !make.trim() ||
          !model.trim() ||
          !year ||
          make.length + model.length > 45
        }
        onClick={() => save([make.trim(), model.trim(), year, engine.trim()])}
      >
        Ruaj veturën
      </Button>
      {vehicle.length > 0 && (
        <Button onClick={() => save([])}>Hiq veturën</Button>
      )}
    </div>
  );
}
