import React, { useMemo, useState } from 'react';
import { Heart, MapPin, ShieldCheck, X } from 'lucide-react';
import type { AdoptablePet, PhilippineCity } from '../types';
import { formatPHP, PHILIPPINE_CITIES } from '../utils/format';

interface AdoptSectionProps {
  pets: AdoptablePet[];
  favoritePetIds: string[];
  onToggleFavoritePet: (petId: string) => void;
  onSubmitAdoption: (payload: {
    petId: string;
    applicantName: string;
    applicantEmail: string;
    applicantPhone: string;
    city: PhilippineCity;
    homeType: string;
    notes: string;
  }) => Promise<void>;
}

export const AdoptSection: React.FC<AdoptSectionProps> = ({
  pets,
  favoritePetIds,
  onToggleFavoritePet,
  onSubmitAdoption,
}) => {
  const [speciesFilter, setSpeciesFilter] = useState<'All' | 'Dog' | 'Cat'>('All');
  const [ageFilter, setAgeFilter] = useState<
    'All' | 'Puppy/Kitten' | 'Young' | 'Adult'
  >('All');
  const [cityFilter, setCityFilter] = useState<string>('All');

  const [selectedPet, setSelectedPet] = useState<AdoptablePet | null>(null);
  const [applicantName, setApplicantName] = useState('Sofia Reyes');
  const [applicantEmail, setApplicantEmail] = useState('sofia@adoptme.ph');
  const [applicantPhone, setApplicantPhone] = useState('+63 917 880 1122');
  const [city, setCity] = useState<PhilippineCity>('Manila');
  const [homeType, setHomeType] = useState('Pet-friendly Condo');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const cityOptions = useMemo(() => {
    const citySet = new Set<string>([
      ...pets.map((p) => p.city),
      ...PHILIPPINE_CITIES,
    ]);
    return ['All', ...Array.from(citySet).sort((a, b) => a.localeCompare(b))];
  }, [pets]);

  const filteredPets = useMemo(() => {
    return pets.filter((pet) => {
      if (speciesFilter !== 'All' && pet.species !== speciesFilter) return false;
      if (ageFilter !== 'All' && pet.ageGroup !== ageFilter) return false;
      if (
        cityFilter !== 'All' &&
        pet.city.toLowerCase() !== cityFilter.toLowerCase()
      ) {
        return false;
      }
      return true;
    });
  }, [pets, speciesFilter, ageFilter, cityFilter]);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPet) return;
    setSubmitting(true);
    try {
      await onSubmitAdoption({
        petId: selectedPet.id,
        applicantName,
        applicantEmail,
        applicantPhone,
        city,
        homeType,
        notes,
      });
      setSelectedPet(null);
      setNotes('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="adopt" className="py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              Adoptable Pets in the Philippines
            </h2>
            <p className="mt-1 text-sm text-slate-800/85 dark:text-purple-100/85">
              Meet vaccinated Aspins and Puspins waiting for loving homes. 0% platform
              commission—any shelter fee goes 100% to rescue care.
            </p>
          </div>

          <div data-pet-sound="arf" className="flex flex-wrap items-center gap-2">
            {(['All', 'Dog', 'Cat'] as const).map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={() => setSpeciesFilter(sp)}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  speciesFilter === sp
                    ? 'bg-gradient-to-r from-[#ec4899] to-[#7c3aed] text-white'
                    : 'border border-purple-200/70 bg-white text-slate-700 dark:border-purple-900/50 dark:bg-[#1B152A] dark:text-slate-200'
                }`}
              >
                {sp === 'All' ? 'Dogs & Cats' : `${sp}s`}
              </button>
            ))}

            <select
              value={ageFilter}
              onChange={(e) => setAgeFilter(e.target.value as any)}
              aria-label="Filter adoptable pets by age"
              className="h-9 rounded-full border border-purple-200 bg-white px-3 text-xs font-medium text-slate-800 focus:outline-none dark:border-purple-800 dark:bg-[#1B152A] dark:text-slate-100"
            >
              <option value="All">All Ages</option>
              <option value="Puppy/Kitten">Puppy / Kitten</option>
              <option value="Young">Young</option>
              <option value="Adult">Adult</option>
            </select>

            <select
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              aria-label="Filter adoptable pets by city"
              className="h-9 rounded-full border border-purple-200 bg-white px-3 text-xs font-medium text-slate-800 focus:outline-none dark:border-purple-800 dark:bg-[#1B152A] dark:text-slate-100"
            >
              {cityOptions.map((c) => (
                <option key={c} value={c}>
                  {c === 'All' ? 'All Philippines' : c}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filteredPets.length === 0 ? (
          <div className="mt-6 rounded-3xl border border-purple-200/70 bg-white p-10 text-center dark:border-purple-900/50 dark:bg-[#1B152A]">
            <p className="font-display text-base font-bold text-slate-900 dark:text-white">
              No adoptable pets listed in {cityFilter} right now
            </p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              View rescue pets across all Philippine cities or clear your filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setSpeciesFilter('All');
                setAgeFilter('All');
                setCityFilter('All');
              }}
              className="mt-4 rounded-full bg-gradient-to-r from-[#ec4899] to-[#7c3aed] px-5 py-2 text-xs font-semibold text-white"
            >
              Show All Philippines
            </button>
          </div>
        ) : (
        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredPets.map((pet) => {
            const isFav = favoritePetIds.includes(pet.id);
            return (
              <article
                key={pet.id}
                className="flex flex-col overflow-hidden rounded-3xl border border-purple-300/80 bg-[#FDF7FF]/95 shadow-sm transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-purple-800/60 dark:bg-[#221138]"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-purple-50 dark:bg-[#251C3A]">
                  <img
                    src={pet.image}
                    alt={`${pet.name}, ${pet.breed}`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => onToggleFavoritePet(pet.id)}
                    aria-label={isFav ? `Remove ${pet.name} from favorites` : `Favorite ${pet.name}`}
                    className={`absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full shadow-md transition-colors ${
                      isFav
                        ? 'bg-pink-500 text-white'
                        : 'bg-white/90 text-slate-600 hover:text-pink-500 dark:bg-[#1B152A]/90 dark:text-slate-200'
                    }`}
                  >
                    <Heart className={`h-4 w-4 ${isFav ? 'fill-current' : ''}`} />
                  </button>
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                      {pet.name}
                    </h3>
                    <span className="text-xs font-medium text-purple-600 dark:text-purple-300">
                      {pet.ageLabel}
                    </span>
                  </div>

                  <p className="mt-0.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                    {pet.breed} · {pet.species}
                  </p>

                  <p className="mt-2 flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                    <MapPin className="h-3.5 w-3.5 text-pink-500" />
                    <span>
                      {pet.city} · {pet.shelterName}
                    </span>
                  </p>

                  <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {pet.story}
                  </p>

                  <div className="mt-3 flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>
                      {pet.vaccinated ? 'Vaccinated' : 'Starter shots'} ·{' '}
                      {pet.adoptionFee === 0
                        ? 'Free adoption (0% fee)'
                        : `${formatPHP(pet.adoptionFee)} direct shelter fee`}
                    </span>
                  </div>

                  <div className="mt-auto pt-4">
                    <button
                      type="button"
                      disabled={pet.status !== 'Available'}
                      onClick={() => {
                        setSelectedPet(pet);
                        setCity(pet.city);
                      }}
                      className="w-full rounded-full bg-gradient-to-r from-[#ec4899] to-[#7c3aed] py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-95 disabled:opacity-50"
                    >
                      {pet.status === 'Available' ? 'Adopt me' : pet.status}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
        )}
      </div>

      {/* Adoption Inquiry Modal */}
      {selectedPet && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="adopt-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={handleApply}
            className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-purple-200 bg-white p-6 shadow-2xl dark:border-purple-900 dark:bg-[#1B152A]"
          >
            <button
              type="button"
              onClick={() => setSelectedPet(null)}
              aria-label="Close adoption form"
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full border border-purple-200 text-slate-500 dark:border-purple-800"
            >
              <X className="h-4 w-4" />
            </button>

            <p className="text-xs font-medium text-purple-600 dark:text-purple-300">
              {selectedPet.shelterName} · 0% Platform Commission
            </p>
            <h3
              id="adopt-modal-title"
              className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white"
            >
              Adopt {selectedPet.name}
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {selectedPet.adoptionFee === 0
                ? 'No adoption fee required.'
                : `Optional shelter recovery fee of ${formatPHP(selectedPet.adoptionFee)} goes 100% directly to ${selectedPet.shelterName}.`}
            </p>

            <div className="mt-4 space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={applicantName}
                    onChange={(e) => setApplicantName(e.target.value)}
                    className="h-10 w-full rounded-xl border border-purple-200 bg-purple-50/40 px-3 text-sm text-slate-900 focus:border-pink-500 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Mobile Number
                  </label>
                  <input
                    type="tel"
                    required
                    value={applicantPhone}
                    onChange={(e) => setApplicantPhone(e.target.value)}
                    className="h-10 w-full rounded-xl border border-purple-200 bg-purple-50/40 px-3 text-sm text-slate-900 focus:border-pink-500 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    value={applicantEmail}
                    onChange={(e) => setApplicantEmail(e.target.value)}
                    className="h-10 w-full rounded-xl border border-purple-200 bg-purple-50/40 px-3 text-sm text-slate-900 focus:border-pink-500 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    City / Municipality
                  </label>
                  <input
                    type="text"
                    list="ph-adopt-cities"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Enter your city or province"
                    className="h-10 w-full rounded-xl border border-purple-200 bg-purple-50/40 px-3 text-sm text-slate-900 focus:border-pink-500 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
                  />
                  <datalist id="ph-adopt-cities">
                    {PHILIPPINE_CITIES.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Home Environment
                </label>
                <select
                  value={homeType}
                  onChange={(e) => setHomeType(e.target.value)}
                  className="h-10 w-full rounded-xl border border-purple-200 bg-purple-50/40 px-3 text-sm text-slate-900 focus:border-pink-500 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
                >
                  <option value="Pet-friendly Condo">Pet-friendly Condo</option>
                  <option value="House with Yard">House with Yard</option>
                  <option value="Townhouse">Townhouse</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Tell the shelter about your home
                </label>
                <textarea
                  rows={3}
                  required
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Share experience with pets or preferred meet-and-greet schedule..."
                  className="w-full rounded-xl border border-purple-200 bg-purple-50/40 p-3 text-sm text-slate-900 focus:border-pink-500 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-5 w-full rounded-full bg-gradient-to-r from-[#ec4899] to-[#7c3aed] py-3 text-sm font-semibold text-white shadow-md hover:opacity-95 disabled:opacity-60"
            >
              {submitting ? 'Sending Application...' : `Send Adoption Application for ${selectedPet.name}`}
            </button>
          </form>
        </div>
      )}
    </section>
  );
};
