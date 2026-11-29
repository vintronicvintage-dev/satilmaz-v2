"use client";

import { useEffect, useId, useState } from "react";
import {
  ISTANBUL_ILCELERI,
  ISTANBUL_UNIVERSITELERI,
  kampusOnerileri,
  type KonumSecimi,
  type KonumTuru,
} from "@/lib/location";

const secimSinifi =
  "w-full rounded-xl border border-[#E5E2D9] bg-white px-3.5 py-2.5 text-sm text-[#1C2520] outline-none focus:border-[#2D6A4F] disabled:bg-gray-50 disabled:text-gray-400";

export default function KonumSecici({
  initial,
  required = true,
  allowEmpty = false,
  onChange,
}: {
  initial?: Partial<KonumSecimi>;
  required?: boolean;
  allowEmpty?: boolean;
  onChange?: (selection: KonumSecimi) => void;
}) {
  const id = useId().replaceAll(":", "");
  const [locationType, setLocationType] = useState<KonumTuru | "">(
    initial?.location_type || (allowEmpty ? "" : "mahalle")
  );
  const [districtId, setDistrictId] = useState(initial?.district_id ?? "");
  const [neighborhoodId, setNeighborhoodId] = useState(initial?.neighborhood_id ?? "");
  const [universityId, setUniversityId] = useState(initial?.university_id ?? "");
  const [campusName, setCampusName] = useState(initial?.campus_name ?? "");

  const selection: KonumSecimi = {
    location_type: locationType,
    district_id: districtId,
    neighborhood_id: neighborhoodId,
    university_id: universityId,
    campus_name: campusName,
  };
  const district = ISTANBUL_ILCELERI.find((item) => item.id === Number(districtId));
  const neighborhoodOptions = district?.neighborhoods ?? [];
  const suggestions = kampusOnerileri(universityId);

  useEffect(() => {
    onChange?.(selection);
    // Parent callbacks are stable state setters; this effect should only follow field changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locationType, districtId, neighborhoodId, universityId, campusName]);

  function changeDistrict(value: string) {
    setDistrictId(value);
    setNeighborhoodId("");
  }

  function changeUniversity(value: string) {
    setUniversityId(value);
    setCampusName("");
  }

  function changeCampus(value: string) {
    setCampusName(value);
  }

  return (
    <div className="space-y-3">
      <label className="block text-sm font-semibold text-[#1C2520]" htmlFor={`location-type-${id}`}>
        Konum türü {required && <span className="text-red-500">*</span>}
      </label>
      <select
        id={`location-type-${id}`}
        name="location_type"
        required={required}
        value={locationType}
        onChange={(event) => {
          setLocationType(event.target.value as KonumTuru | "");
          setNeighborhoodId("");
          setUniversityId("");
          setCampusName("");
          if (event.target.value === "kampus") setDistrictId("");
        }}
        className={secimSinifi}
      >
        {allowEmpty && <option value="">Konum türü seç (isteğe bağlı)</option>}
        <option value="mahalle">Semt / mahalle</option>
        <option value="kampus">Üniversite / kampüs</option>
      </select>

      {locationType === "mahalle" && (
        <>
          <label className="block text-sm font-semibold text-[#1C2520]" htmlFor={`district-${id}`}>
            İlçe {required && <span className="text-red-500">*</span>}
          </label>
          <select
            id={`district-${id}`}
            name="district_id"
            required={required}
            value={districtId}
            onChange={(event) => changeDistrict(event.target.value)}
            className={secimSinifi}
          >
            <option value="">İlçe seç</option>
            {ISTANBUL_ILCELERI.map((item) => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </select>
        </>
      )}

      {locationType === "mahalle" && (
        <>
          <label className="block text-sm font-semibold text-[#1C2520]" htmlFor={`neighborhood-${id}`}>
            Semt / mahalle {required && <span className="text-red-500">*</span>}
          </label>
          <select
            id={`neighborhood-${id}`}
            name="neighborhood_id"
            required={required}
            disabled={!districtId}
            value={neighborhoodId}
            onChange={(event) => setNeighborhoodId(event.target.value)}
            className={secimSinifi}
          >
            <option value="">{districtId ? "Mahalle seç" : "Önce ilçe seç"}</option>
            {neighborhoodOptions.map((item) => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </select>
        </>
      )}

      {locationType === "kampus" && (
        <>
          <label className="block text-sm font-semibold text-[#1C2520]" htmlFor={`university-${id}`}>
            Üniversite {required && <span className="text-red-500">*</span>}
          </label>
          <select
            id={`university-${id}`}
            name="university_id"
            required={required}
            value={universityId}
            onChange={(event) => changeUniversity(event.target.value)}
            className={secimSinifi}
          >
            <option value="">Üniversite seç</option>
            {ISTANBUL_UNIVERSITELERI.map((item) => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </select>
          <label className="block text-sm font-semibold text-[#1C2520]" htmlFor={`campus-${id}`}>
            Kampüs / yerleşke {required && <span className="text-red-500">*</span>}
          </label>
          <input
            id={`campus-${id}`}
            name="campus_name"
            list={`campus-options-${id}`}
            required={required}
            maxLength={100}
            disabled={!universityId}
            value={campusName}
            onChange={(event) => changeCampus(event.target.value)}
            placeholder={universityId ? "Kampüs ara veya adını yaz" : "Önce üniversite seç"}
            className={secimSinifi}
          />
          <datalist id={`campus-options-${id}`}>
            {suggestions.map((item) => (
              <option key={item.name} value={item.name}>{item.district} ilçesi</option>
            ))}
          </datalist>
          {universityId && suggestions.length === 0 && (
            <p className="text-xs text-gray-500">Kampüs adını yazabilirsin.</p>
          )}
        </>
      )}
    </div>
  );
}
