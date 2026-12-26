"use client";

import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { Label } from "@/components/steps/shared";
import { readCoordinates } from "@/lib/mapLink";

// Google Map option of a lead form: find the place on Google Maps, paste its link or "latitude, longitude" here and see
// the pin on the map. `onPick` gets { latitude, longitude }, or null to remove the location. No Google API key needed.
export default function MapPicker({ latitude, longitude, address, onPick }) {
  const [text, setText] = useState("");
  const [typed, setTyped] = useState(null); // { lat, lng } while the coordinate boxes are being typed in
  const chosen = latitude != null && longitude != null;
  const search = chosen ? `${latitude},${longitude}` : address;
  const openUrl = search ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(search)}` : "https://www.google.com/maps";
  const unread = text.trim() && !readCoordinates(text);

  const boxes = typed ?? { lat: latitude ?? "", lng: longitude ?? "" };
  const number = (value, max) => (/^-?\d+(\.\d+)?$/.test(String(value).trim()) && Math.abs(value) <= max ? Number(Number(value).toFixed(7)) : null);
  function typeCoordinate(key, value) {
    const pair = readCoordinates(value); // "lat, long" or a Maps link pasted into either box fills both
    if (pair) { setTyped(null); onPick(pair); return; }
    const next = { ...boxes, [key]: value };
    const lat = number(next.lat, 90), lng = number(next.lng, 180);
    setTyped(next);
    onPick(lat != null && lng != null ? { latitude: lat, longitude: lng } : null);
  }
  const noSubmit = (e) => { if (e.key === "Enter") e.preventDefault(); };

  function type(value) {
    setText(value);
    const found = readCoordinates(value);
    if (found) { setTyped(null); onPick(found); }
  }

  return (
    <div className="sm:col-span-2 lg:col-span-3">
      <Label>Google Map Location</Label>
      <div className="mb-2 grid gap-2 sm:grid-cols-2">
        {[["lat", "Latitude"], ["lng", "Longitude"]].map(([key, label]) => (
          <input key={key} className="field" inputMode="decimal" placeholder={label} aria-label={label} value={boxes[key]} onChange={(e) => typeCoordinate(key, e.target.value)} onKeyDown={noSubmit} />
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <input className="field min-w-0 flex-1 basis-64" placeholder="Or paste a Google Maps link" aria-label="Google Maps link or latitude, longitude"
          value={text} onChange={(e) => type(e.target.value)} onKeyDown={noSubmit} />
        <a href={openUrl} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-2 rounded-lg border border-brand px-3 text-sm font-semibold text-brand-dark hover:bg-brand-50">
          <ExternalLink size={15} /> Open Google Maps
        </a>
      </div>
      {unread && <div className="mt-1.5 text-xs font-medium text-rose-600">No location found in this text. A short share link cannot be read: open it, then copy the full link or the latitude, longitude.</div>}
      {chosen && (
        <div className="mt-2">
          <iframe title="Chosen location on Google Maps" src={`https://maps.google.com/maps?q=${latitude},${longitude}&z=16&output=embed`} loading="lazy" className="h-56 w-full rounded-lg border border-slate-200" />
          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span>{latitude}, {longitude}</span>
            <button type="button" onClick={() => { setText(""); setTyped(null); onPick(null); }} className="font-semibold text-rose-600 hover:underline">Remove location</button>
          </div>
        </div>
      )}
    </div>
  );
}
