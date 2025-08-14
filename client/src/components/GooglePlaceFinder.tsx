import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Search, MapPin, ExternalLink, CheckCircle, AlertCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

type Place = { 
  placeId: string; 
  name: string; 
  address?: string;
};

type GooglePlaceFinderProps = {
  initialPlace?: Place | null;
  onSaved?: (place: Place) => void;
};

export default function GooglePlaceFinder({ initialPlace, onSaved }: GooglePlaceFinderProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Place[]>([]);
  const [searching, setSearching] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selected, setSelected] = useState<Place | null>(initialPlace || null);
  const { toast } = useToast();

  async function search() {
    if (!query.trim()) return;
    
    setSearching(true);
    try {
      const response = await fetch(`/api/google/places?query=${encodeURIComponent(query)}`, {
        credentials: 'include'
      });
      
      if (!response.ok) {
        throw new Error('Search failed');
      }
      
      const data = await response.json();
      setResults(data.results || []);
      
      if (data.results?.length === 0) {
        toast({
          title: "No results found",
          description: "Try a different search term or check your business name and location.",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Search error:', error);
      toast({
        title: "Search failed", 
        description: "Please try again or contact support if the problem persists.",
        variant: "destructive"
      });
    } finally {
      setSearching(false);
    }
  }

  async function save(place: Place) {
    setSaving(true);
    try {
      const response = await fetch('/api/profile/google-place', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          placeId: place.placeId,
          name: place.name,
          address: place.address
        })
      });

      if (!response.ok) {
        throw new Error('Failed to save place');
      }

      const data = await response.json();
      setSelected(place);
      onSaved?.(place);
      
      toast({
        title: "Google Place saved!",
        description: `${place.name} is now connected to your profile. Customers can now leave Google reviews.`,
      });

      // Clear search results after successful save
      setResults([]);
      setQuery('');
    } catch (error) {
      console.error('Save error:', error);
      toast({
        title: "Save failed",
        description: "Please try again or contact support if the problem persists.",
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="bg-slate-800 border-slate-700">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-white">
          <MapPin className="w-5 h-5 text-emerald-500" />
          Connect Google Reviews
        </CardTitle>
        <p className="text-slate-400 text-sm">
          Search for your business as it appears on Google Maps. We'll generate a direct review link for customers.
        </p>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Search Section */}
        <div className="space-y-3">
          <div className="flex gap-2">
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g., Gratitude Valet Dallas TX"
              className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-400"
              onKeyDown={(e) => e.key === 'Enter' && search()}
            />
            <Button
              onClick={search}
              disabled={!query.trim() || searching}
              className="bg-emerald-600 hover:bg-emerald-700 shrink-0"
            >
              {searching ? (
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                >
                  <Search className="w-4 h-4" />
                </motion.div>
              ) : (
                <Search className="w-4 h-4" />
              )}
              Find
            </Button>
          </div>
        </div>

        {/* Search Results */}
        <AnimatePresence>
          {results.length > 0 && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="space-y-3"
            >
              <h4 className="text-sm font-medium text-slate-300">Search Results</h4>
              {results.map((place, index) => (
                <motion.div
                  key={place.placeId}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="bg-slate-700 border border-slate-600 rounded-lg p-4 hover:border-emerald-500/50 transition-colors"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <h5 className="font-medium text-white truncate">{place.name}</h5>
                      {place.address && (
                        <p className="text-sm text-slate-400 mt-1">{place.address}</p>
                      )}
                      <Badge variant="outline" className="mt-2 text-xs border-slate-500 text-slate-300">
                        Place ID: {place.placeId.slice(0, 20)}...
                      </Badge>
                    </div>
                    <Button
                      onClick={() => save(place)}
                      disabled={saving}
                      size="sm"
                      className="bg-emerald-600 hover:bg-emerald-700 shrink-0"
                    >
                      {saving ? 'Saving...' : 'Use This Place'}
                    </Button>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Currently Selected Place */}
        {selected && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-emerald-900/20 border border-emerald-500/30 rounded-lg p-4"
          >
            <div className="flex items-start gap-3">
              <CheckCircle className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
              <div className="flex-1">
                <h4 className="font-medium text-emerald-400">Connected Business</h4>
                <p className="text-white font-medium mt-1">{selected.name}</p>
                {selected.address && (
                  <p className="text-slate-300 text-sm mt-1">{selected.address}</p>
                )}
                <div className="mt-3">
                  <Button
                    onClick={() => {
                      const reviewUrl = `https://search.google.com/local/writereview?placeid=${encodeURIComponent(selected.placeId)}`;
                      window.open(reviewUrl, '_blank');
                    }}
                    variant="outline"
                    size="sm"
                    className="border-emerald-500 text-emerald-400 hover:bg-emerald-500/10"
                  >
                    <ExternalLink className="w-4 h-4 mr-2" />
                    Test Review Link
                  </Button>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* Instructions */}
        <div className="bg-slate-700/50 border border-slate-600 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
            <div className="text-sm">
              <h5 className="font-medium text-blue-400 mb-2">How to find your business:</h5>
              <ul className="text-slate-300 space-y-1">
                <li>• Search exactly as customers would find you on Google</li>
                <li>• Include your city or area (e.g., "Restaurant Name Dallas")</li>
                <li>• Use your official business name from Google Maps</li>
                <li>• If no results appear, try shorter or different keywords</li>
              </ul>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}