"use client";

import React, { useEffect, useState, useMemo, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Search,
  MapPin,
  Calendar,
  Tag,
  Filter,
  FilePlus2,
  PackageCheck,
} from "lucide-react";
import {
  Card,
  CardContent,
  Badge,
  Button,
  Input,
  Select,
  EmptyState,
} from "@/components/ui/primitives";
import {
  ITEM_CATEGORIES,
  CAMPUS_LOCATIONS,
  formatDateTime,
} from "@/lib/utils";
import type { PublicItem } from "@/types";

export default function BrowseItemsPage() {
  const [lostItems, setLostItems] = useState<PublicItem[]>([]);
  const [foundItems, setFoundItems] = useState<PublicItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [tab, setTab] = useState<"all" | "lost" | "found">("all");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [location, setLocation] = useState("all");
  const [dateFilter, setDateFilter] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/items/lost").then((r) => r.json()),
      fetch("/api/items/found").then((r) => r.json()),
    ])
      .then(([lostRes, foundRes]) => {
        if (!active) return;
        setLostItems(lostRes.items || []);
        setFoundItems(foundRes.items || []);
      })
      .catch(() => {
        if (active) setError("Could not load campus items.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filterList = useCallback(
    (items: PublicItem[]) =>
      items.filter((item) => {
        const q = query.trim().toLowerCase();
        if (q) {
          const hay = `${item.item_name} ${item.description} ${item.colour} ${
            item.brand || ""
          } ${item.location}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        if (category !== "all" && item.category !== category) return false;
        if (location !== "all" && item.location !== location) return false;
        if (dateFilter) {
          const itemDate = new Date(item.event_at).toISOString().slice(0, 10);
          if (itemDate < dateFilter) return false;
        }
        return true;
      }),
    [query, category, location, dateFilter]
  );

  const filteredLost = useMemo(
    () => filterList(lostItems),
    [lostItems, filterList]
  );
  const filteredFound = useMemo(
    () => filterList(foundItems),
    [foundItems, filterList]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
            Browse Campus Items
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Search lost and found reports across campus. Private contact details
            and verification answers are never exposed publicly.
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <Link href="/report-lost">
            <Button variant="primary" className="text-xs px-3 py-2 whitespace-nowrap">
              <FilePlus2 className="h-3.5 w-3.5" />
              Report Lost
            </Button>
          </Link>
          <Link href="/report-found">
            <Button variant="violet" className="text-xs px-3 py-2 whitespace-nowrap">
              <PackageCheck className="h-3.5 w-3.5" />
              Report Found
            </Button>
          </Link>
        </div>
      </div>

      {/* Filters Bar */}
      <Card>
        <CardContent className="p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-5">
            <div className="relative lg:col-span-2">
              <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <Input
                id="items-search"
                name="query"
                aria-label="Search items"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by item, colour, brand, or keyword..."
                className="pl-10"
              />
            </div>

            <Select
              id="items-category"
              name="category"
              aria-label="Filter by category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="all">All Categories</option>
              {ITEM_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>

            <Select
              id="items-location"
              name="location"
              aria-label="Filter by campus location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            >
              <option value="all">All Campus Locations</option>
              {CAMPUS_LOCATIONS.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </Select>

            <Input
              id="items-date"
              name="dateFilter"
              aria-label="Filter items on or after this date"
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              title="Filter items on or after this date"
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
            <div className="flex items-center gap-2">
              {(["all", "lost", "found"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
                    tab === t
                      ? "bg-[#0F172A] text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {t === "all"
                    ? `All (${filteredLost.length + filteredFound.length})`
                    : t === "lost"
                    ? `Lost (${filteredLost.length})`
                    : `Found (${filteredFound.length})`}
                </button>
              ))}
            </div>

            {(query || category !== "all" || location !== "all" || dateFilter) && (
              <button
                onClick={() => {
                  setQuery("");
                  setCategory("all");
                  setLocation("all");
                  setDateFilter("");
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 cursor-pointer"
              >
                <Filter className="h-3 w-3" />
                Reset filters
              </button>
            )}
          </div>
        </CardContent>
      </Card>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="h-72 animate-pulse rounded-2xl bg-slate-200/70"
            />
          ))}
        </div>
      ) : (
        <div className="space-y-8">
          {(tab === "all" || tab === "lost") && (
            <section className="space-y-4">
              <h2 className="text-lg font-semibold text-[#0F172A] flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-blue-600" />
                Lost Items ({filteredLost.length})
              </h2>
              {filteredLost.length === 0 ? (
                <EmptyState
                  icon={<Search className="h-5 w-5" />}
                  title="No matching lost items"
                  description="Try adjusting your search query or filters."
                />
              ) : (
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
                  {filteredLost.map((item) => (
                    <ItemCard key={item.id} item={item} />
                  ))}
                </div>
              )}
            </section>
          )}

          {(tab === "all" || tab === "found") && (
            <section className="space-y-4">
              <h2 className="text-lg font-semibold text-[#0F172A] flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-violet-600" />
                Found Items ({filteredFound.length})
              </h2>
              {filteredFound.length === 0 ? (
                <EmptyState
                  icon={<Search className="h-5 w-5" />}
                  title="No matching found items"
                  description="Try adjusting your search query or filters."
                />
              ) : (
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
                  {filteredFound.map((item) => (
                    <ItemCard key={item.id} item={item} />
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}

function ItemCard({ item }: { item: PublicItem }) {
  return (
    <Link href={`/items/${item.type}/${item.id}`} className="group block">
      <Card className="h-full overflow-hidden transition-all group-hover:border-blue-300 group-hover:shadow-md">
        <div className="relative h-28 sm:h-44 w-full bg-slate-100 overflow-hidden">
          {item.image_url ? (
            <Image
              src={item.image_url}
              alt={item.item_name}
              fill
              className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-xs text-slate-400">
              No photo uploaded
            </div>
          )}
          <div className="absolute left-2 top-2 sm:left-3 sm:top-3 flex flex-wrap gap-1 sm:gap-1.5">
            <Badge variant={item.type === "lost" ? "blue" : "violet"}>
              {item.type === "lost" ? "Lost" : "Found"}
            </Badge>
            {item.is_demo && <Badge variant="demo">Demo</Badge>}
          </div>
          <div className="absolute right-2 top-2 sm:right-3 sm:top-3">
            <Badge
              variant={
                item.status === "recovered"
                  ? "success"
                  : item.status === "potential_match"
                  ? "violet"
                  : "default"
              }
            >
              {item.status.replace(/_/g, " ")}
            </Badge>
          </div>
        </div>

        <CardContent className="p-2.5 space-y-1.5 sm:p-4 sm:space-y-2.5">
          <h3 className="truncate text-sm sm:text-base font-semibold text-[#0F172A]">
            {item.item_name}
          </h3>
          <p className="text-xs text-slate-600 line-clamp-2">
            {item.description}
          </p>
          <div className="space-y-1 pt-1 text-xs text-slate-500">
            <div className="flex items-center gap-1.5">
              <Tag className="h-3.5 w-3.5 text-slate-400" />
              <span>
                {item.category} · {item.colour}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-slate-400" />
              <span className="truncate">{item.location}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
              <span>{formatDateTime(item.event_at)}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
