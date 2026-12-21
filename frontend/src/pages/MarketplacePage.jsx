import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BellPlus,
  CheckCircle2,
  CreditCard,
  FileText,
  Fuel,
  Gauge,
  LayoutGrid,
  List,
  MapPin,
  MessageSquare,
  RotateCcw,
  Search,
  Settings2,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { apiRequest, formatINR } from '../api/client';
import { useAuth } from '../context/AuthContext';

const EMPTY_FILTERS = {
  query: '',
  make: '',
  model: '',
  minPrice: '',
  maxPrice: '',
  minYear: '',
  maxMileage: '',
};

const QUICK_MAKES = ['Tesla', 'Porsche', 'BMW', 'Toyota', 'Audi'];
const FUEL_FILTERS = ['ALL', 'Electric', 'Hybrid', 'Petrol', 'Diesel'];

export default function MarketplacePage() {
  const { user } = useAuth();
  const [cars, setCars] = useState([]);
  const [spotlightCar, setSpotlightCar] = useState(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [alertSaved, setAlertSaved] = useState('');
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [fuelFilter, setFuelFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('newest');
  const [viewMode, setViewMode] = useState('grid');

  const fetchCars = async (activeFilters = filters) => {
    setLoading(true);
    setFetchError('');
    try {
      const params = new URLSearchParams();
      Object.entries(activeFilters).forEach(([k, v]) => {
        if (v !== '' && v !== null) params.append(k, v);
      });
      const data = await apiRequest(`/api/cars?${params.toString()}`);
      setCars(data);
      if (data.length > 0 && !spotlightCar) {
        setSpotlightCar(data[0]);
      }
    } catch (err) {
      setFetchError(err.message || 'Unable to load vehicle inventory.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCars(EMPTY_FILTERS);
  }, []);

  const displayedCars = useMemo(() => {
    let list = [...cars];
    if (fuelFilter !== 'ALL') {
      list = list.filter((c) => (c.fuelType || '').toLowerCase() === fuelFilter.toLowerCase());
    }
    switch (sortBy) {
      case 'price_asc':
        list.sort((a, b) => Number(a.price) - Number(b.price));
        break;
      case 'price_desc':
        list.sort((a, b) => Number(b.price) - Number(a.price));
        break;
      case 'mileage_asc':
        list.sort((a, b) => Number(a.mileage) - Number(b.mileage));
        break;
      case 'year_desc':
        list.sort((a, b) => Number(b.manufactureYear) - Number(a.manufactureYear));
        break;
      default:
        break;
    }
    return list;
  }, [cars, fuelFilter, sortBy]);

  const handleSearch = (e) => {
    if (e) e.preventDefault();
    fetchCars(filters);
  };

  const applyQuickMake = (make) => {
    const next = { ...filters, make: filters.make === make ? '' : make };
    setFilters(next);
    fetchCars(next);
  };

  const removeFilter = (key) => {
    const next = { ...filters, [key]: '' };
    setFilters(next);
    fetchCars(next);
  };

  const handleReset = () => {
    setFilters(EMPTY_FILTERS);
    setFuelFilter('ALL');
    setSortBy('newest');
    fetchCars(EMPTY_FILTERS);
  };

  const saveSearchAlert = async () => {
    if (!user) return;
    setAlertSaved('');
    try {
      await apiRequest('/api/users/alerts', {
        method: 'POST',
        body: JSON.stringify({
          make: filters.make || null,
          model: filters.model || null,
          maxPrice: filters.maxPrice || null,
          minYear: filters.minYear || null,
        }),
      });
      setAlertSaved('Alert saved! You will get real-time notifications for matching listings.');
      setTimeout(() => setAlertSaved(''), 4500);
    } catch (err) {
      setFetchError(err.message);
    }
  };

  const activeFilterEntries = Object.entries(filters).filter(([, v]) => v !== '' && v !== null);

  return (
    <div>
      {/* Split Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 pb-20 pt-10 text-white sm:pt-14">
        <div className="pointer-events-none absolute -left-24 top-0 h-80 w-80 rounded-full bg-blue-600/20 blur-3xl" />
        <div className="pointer-events-none absolute -right-24 bottom-0 h-80 w-80 rounded-full bg-indigo-500/20 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-500/10 px-3.5 py-1.5 text-xs font-semibold text-blue-200">
                <Sparkles className="h-3.5 w-3.5 text-blue-400" />
                Verified Vehicles · Transparent Pricing · Instant PDF Invoices
              </div>

              <h1 className="mt-4 font-display text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
                Buy & Sell Cars With{' '}
                <span className="bg-gradient-to-r from-blue-400 to-cyan-300 bg-clip-text text-transparent">
                  Complete Confidence
                </span>
              </h1>

              <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-300">
                Explore admin-approved listings, chat directly with sellers, split purchases into flexible monthly installments, and track every payment in real time.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <a
                  href="#inventory"
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/30 transition hover:bg-blue-500"
                >
                  Explore Inventory
                  <ArrowRight className="h-4 w-4" />
                </a>
                {!user && (
                  <Link
                    to="/auth?mode=register"
                    className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-5 py-3 text-sm font-bold text-white backdrop-blur transition hover:bg-white/20"
                  >
                    Register as Buyer / Seller
                  </Link>
                )}
              </div>

              <div className="mt-8 grid grid-cols-3 gap-4 border-t border-white/10 pt-6 sm:max-w-lg">
                <div>
                  <p className="text-xl font-extrabold text-white">100%</p>
                  <p className="text-xs text-slate-400">Admin-Reviewed</p>
                </div>
                <div>
                  <p className="text-xl font-extrabold text-white">1–12 Mo</p>
                  <p className="text-xs text-slate-400">Flexible Installments</p>
                </div>
                <div>
                  <p className="text-xl font-extrabold text-white">3 Gateways</p>
                  <p className="text-xs text-slate-400">Stripe · PayPal · Razorpay</p>
                </div>
              </div>
            </div>

            {/* Hero Spotlight Card */}
            <div className="lg:col-span-5">
              {spotlightCar ? (
                <Link
                  to={`/cars/${spotlightCar.id}`}
                  className="group block overflow-hidden rounded-2xl border border-white/15 bg-white/10 p-3 shadow-2xl backdrop-blur-md transition hover:border-blue-400/50"
                >
                  <div className="relative h-56 overflow-hidden rounded-xl bg-slate-800">
                    <img
                      src={
                        spotlightCar.photoUrls?.[0] ||
                        'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1000&q=80'
                      }
                      alt={`${spotlightCar.make} ${spotlightCar.model}`}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    <span className="absolute left-3 top-3 rounded-full bg-blue-600 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-white shadow">
                      Featured Listing
                    </span>
                    <span className="absolute bottom-3 right-3 rounded-lg bg-slate-950/80 px-2.5 py-1 text-xs font-bold text-white backdrop-blur">
                      {spotlightCar.manufactureYear}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center justify-between px-1">
                    <div>
                      <h2 className="text-lg font-bold text-white">
                        {spotlightCar.make} {spotlightCar.model}
                      </h2>
                      <p className="text-xs text-slate-300">
                        {Number(spotlightCar.mileage).toLocaleString()} mi · {spotlightCar.fuelType} · {spotlightCar.location}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xl font-extrabold text-cyan-300">
                        {formatINR(spotlightCar.price)}
                      </p>
                      <p className="text-[11px] text-slate-300">
                        ~{formatINR(Math.round(Number(spotlightCar.price) / 12))}/mo
                      </p>
                    </div>
                  </div>
                </Link>
              ) : (
                <div className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur">
                  <div className="h-52 animate-pulse rounded-xl bg-white/10" />
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Floating Search Bar */}
      <div className="relative z-10 mx-auto -mt-12 max-w-7xl px-4 sm:px-6 lg:px-8">
        <form
          onSubmit={handleSearch}
          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xl shadow-slate-900/5"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
            <div className="relative lg:col-span-4">
              <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                value={filters.query}
                onChange={(e) => setFilters({ ...filters, query: e.target.value })}
                placeholder="Search make, model, or keyword..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
              />
            </div>
            <div className="lg:col-span-2">
              <input
                value={filters.make}
                onChange={(e) => setFilters({ ...filters, make: e.target.value })}
                placeholder="Brand (e.g. Tesla)"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
              />
            </div>
            <div className="lg:col-span-2">
              <input
                value={filters.model}
                onChange={(e) => setFilters({ ...filters, model: e.target.value })}
                placeholder="Model (e.g. Model 3)"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
              />
            </div>
            <div className="lg:col-span-2">
              <input
                type="number"
                value={filters.maxPrice}
                onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })}
                placeholder="Max Price (₹)"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
              />
            </div>
            <div className="lg:col-span-2">
              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700"
              >
                <Search className="h-4 w-4" />
                Search Cars
              </button>
            </div>
          </div>

          {/* Quick Pills Row */}
          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-semibold text-slate-500">Popular Brands:</span>
              {QUICK_MAKES.map((make) => (
                <button
                  key={make}
                  type="button"
                  onClick={() => applyQuickMake(make)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    filters.make.toLowerCase() === make.toLowerCase()
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {make}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-semibold text-slate-500">Fuel:</span>
              {FUEL_FILTERS.map((fuel) => (
                <button
                  key={fuel}
                  type="button"
                  onClick={() => setFuelFilter(fuel)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    fuelFilter === fuel
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {fuel === 'ALL' ? 'All Fuels' : fuel}
                </button>
              ))}
            </div>
          </div>
        </form>
      </div>

      {/* Main Two-Column Marketplace */}
      <section id="inventory" className="mx-auto mt-10 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left Sticky Filter Sidebar */}
          <aside className="lg:col-span-3">
            <div className="sticky top-24 space-y-5">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <Settings2 className="h-4 w-4 text-blue-600" />
                    Refine Filters
                  </h3>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-blue-600"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset
                  </button>
                </div>

                <form onSubmit={handleSearch} className="mt-4 space-y-4">
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="text-xs font-semibold text-slate-600">Min Price (₹)</label>
                      <input
                        type="number"
                        value={filters.minPrice}
                        onChange={(e) => setFilters({ ...filters, minPrice: e.target.value })}
                        placeholder="₹5,00,000"
                        className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-600">Max Price (₹)</label>
                      <input
                        type="number"
                        value={filters.maxPrice}
                        onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })}
                        placeholder="₹1,00,00,000"
                        className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-600">Minimum Year</label>
                    <input
                      type="number"
                      value={filters.minYear}
                      onChange={(e) => setFilters({ ...filters, minYear: e.target.value })}
                      placeholder="e.g. 2021"
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-600">Maximum Mileage</label>
                    <input
                      type="number"
                      value={filters.maxMileage}
                      onChange={(e) => setFilters({ ...filters, maxMileage: e.target.value })}
                      placeholder="e.g. 30000"
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full rounded-xl bg-slate-900 py-2.5 text-xs font-bold text-white transition hover:bg-slate-800"
                  >
                    Apply Filters
                  </button>
                </form>
              </div>

              {/* Saved Search Alert Card */}
              <div className="rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-50 to-indigo-50 p-5">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <BellPlus className="h-4 w-4 text-blue-600" />
                  Live Listing Alerts
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  Save your current Brand, Model, Price, and Year criteria to get instant WebSocket alerts when matching cars are approved.
                </p>
                {user ? (
                  <button
                    type="button"
                    onClick={saveSearchAlert}
                    className="mt-3 w-full rounded-xl bg-blue-600 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-blue-700"
                  >
                    Save Current Search Alert
                  </button>
                ) : (
                  <Link
                    to="/auth"
                    className="mt-3 block w-full rounded-xl bg-white py-2 text-center text-xs font-bold text-blue-700 shadow-sm ring-1 ring-blue-200 hover:bg-blue-50"
                  >
                    Sign in to Save Alerts
                  </Link>
                )}
                {alertSaved && (
                  <p className="mt-2 text-xs font-semibold text-emerald-700">{alertSaved}</p>
                )}
              </div>
            </div>
          </aside>

          {/* Right Inventory Area */}
          <div className="lg:col-span-9">
            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 shadow-sm">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  Available Vehicles{' '}
                  <span className="ml-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-600">
                    {displayedCars.length}
                  </span>
                </h2>
              </div>

              <div className="flex items-center gap-3">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 focus:border-blue-500 focus:outline-none"
                >
                  <option value="newest">Sort: Featured / Newest</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="mileage_asc">Lowest Mileage</option>
                  <option value="year_desc">Newest Year</option>
                </select>

                <div className="hidden items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 sm:flex">
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    className={`rounded-md p-1.5 transition ${
                      viewMode === 'grid' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500'
                    }`}
                    title="Grid view"
                  >
                    <LayoutGrid className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    className={`rounded-md p-1.5 transition ${
                      viewMode === 'list' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500'
                    }`}
                    title="List view"
                  >
                    <List className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Active Filter Chips */}
            {(activeFilterEntries.length > 0 || fuelFilter !== 'ALL') && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {activeFilterEntries.map(([key, val]) => (
                  <span
                    key={key}
                    className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700"
                  >
                    {key}: {val}
                    <button type="button" onClick={() => removeFilter(key)} className="hover:text-blue-900">
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
                {fuelFilter !== 'ALL' && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                    fuel: {fuelFilter}
                    <button type="button" onClick={() => setFuelFilter('ALL')} className="hover:text-slate-900">
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                )}
              </div>
            )}

            {/* Fetch Error State */}
            {fetchError && (
              <div className="mt-5 flex items-center justify-between rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">
                <span>{fetchError}</span>
                <button
                  type="button"
                  onClick={() => fetchCars(filters)}
                  className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-700"
                >
                  Retry
                </button>
              </div>
            )}

            {/* Inventory Grid / List */}
            {loading ? (
              <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div key={i} className="h-88 animate-pulse rounded-2xl border border-slate-200 bg-white p-4">
                    <div className="h-44 rounded-xl bg-slate-200" />
                    <div className="mt-4 h-5 w-2/3 rounded bg-slate-200" />
                    <div className="mt-2 h-4 w-1/2 rounded bg-slate-100" />
                  </div>
                ))}
              </div>
            ) : displayedCars.length === 0 ? (
              <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-white p-14 text-center">
                <p className="text-base font-bold text-slate-800">No vehicles match your current criteria.</p>
                <p className="mt-1 text-sm text-slate-500">
                  Try clearing one or more filters, or save a search alert to be notified when a match arrives.
                </p>
                <button
                  type="button"
                  onClick={handleReset}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset All Filters
                </button>
              </div>
            ) : (
              <div
                className={
                  viewMode === 'grid'
                    ? 'mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3'
                    : 'mt-5 space-y-4'
                }
              >
                {displayedCars.map((car) => {
                  const monthlyEstimate = Math.round(Number(car.price) / 12);
                  return (
                    <Link
                      key={car.id}
                      to={`/cars/${car.id}`}
                      className={`group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-lg ${
                        viewMode === 'list' ? 'flex flex-col sm:flex-row' : 'flex flex-col'
                      }`}
                    >
                      <div
                        className={`relative overflow-hidden bg-slate-200 ${
                          viewMode === 'list' ? 'h-52 w-full shrink-0 sm:h-auto sm:w-72' : 'h-48 w-full'
                        }`}
                      >
                        <img
                          src={
                            car.photoUrls?.[0] ||
                            'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=900&q=80'
                          }
                          alt={`${car.make} ${car.model}`}
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                        />
                        <div className="absolute inset-x-3 top-3 flex items-center justify-between">
                          <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-bold text-slate-900 shadow-sm backdrop-blur">
                            {car.fuelType || 'Petrol'}
                          </span>
                          <span className="rounded-full bg-slate-900/85 px-2.5 py-0.5 text-xs font-bold text-white backdrop-blur">
                            {car.manufactureYear}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-1 flex-col justify-between p-5">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-[11px] font-bold uppercase tracking-wider text-blue-600">
                                {car.make}
                              </p>
                              <h3 className="text-lg font-extrabold text-slate-900 group-hover:text-blue-700">
                                {car.model}
                              </h3>
                            </div>
                            <div className="text-right">
                              <span className="text-lg font-extrabold text-slate-900">
                                {formatINR(car.price)}
                              </span>
                              <p className="text-[11px] font-medium text-emerald-700">
                                From ~{formatINR(monthlyEstimate)}/mo
                              </p>
                            </div>
                          </div>

                          <div className="mt-3.5 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-2.5 text-xs text-slate-600">
                            <span className="inline-flex items-center gap-1.5">
                              <Gauge className="h-3.5 w-3.5 text-slate-400" />
                              {Number(car.mileage).toLocaleString()} mi
                            </span>
                            <span className="inline-flex items-center gap-1.5 truncate">
                              <Fuel className="h-3.5 w-3.5 text-slate-400" />
                              {car.transmission || 'Automatic'}
                            </span>
                            <span className="col-span-2 inline-flex items-center gap-1.5 truncate">
                              <MapPin className="h-3.5 w-3.5 text-slate-400" />
                              {car.location || 'India'}
                            </span>
                          </div>

                          {car.features?.length > 0 && (
                            <div className="mt-3.5 flex flex-wrap gap-1.5">
                              {car.features.slice(0, 3).map((feat, idx) => (
                                <span
                                  key={idx}
                                  className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600"
                                >
                                  {feat}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                          <span className="font-medium text-slate-500">
                            Seller: <strong className="text-slate-700">{car.seller?.fullName}</strong>
                          </span>
                          <span className="inline-flex items-center gap-1 font-bold text-blue-600 group-hover:translate-x-0.5 transition">
                            View Details
                            <ArrowRight className="h-3.5 w-3.5" />
                          </span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* How It Works Strip */}
      <section className="mx-auto mt-16 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm sm:p-10">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-blue-600">Seamless Workflow</p>
            <h2 className="mt-1 font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">
              From Discovery to Keys in 4 Simple Steps
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl bg-slate-50 p-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-sm font-bold text-slate-900">1. Browse Verified Cars</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Every vehicle listing is reviewed by an admin before going live on the marketplace.
              </p>
            </div>

            <div className="rounded-2xl bg-slate-50 p-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white">
                <MessageSquare className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-sm font-bold text-slate-900">2. Message Sellers Directly</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Ask about service records, inspections, and pricing directly on any vehicle page.
              </p>
            </div>

            <div className="rounded-2xl bg-slate-50 p-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white">
                <CreditCard className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-sm font-bold text-slate-900">3. Pay Full or Installments</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Checkout securely via Stripe, PayPal, or Razorpay in 1, 3, 6, or 12 monthly payments.
              </p>
            </div>

            <div className="rounded-2xl bg-slate-50 p-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white">
                <FileText className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-sm font-bold text-slate-900">4. Download PDF Invoices</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Receive real-time WebSocket updates, automatic PDF invoices, and rate your seller.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
