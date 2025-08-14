/**
 * Google Maps API integration for Place ID lookup and review URL generation
 */

export async function searchPlacesByText(query: string): Promise<Array<{
  placeId: string;
  name: string;
  address: string;
}>> {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) {
    console.error('Google Maps API key not configured');
    return [];
  }

  try {
    console.log(`[GOOGLE PLACES] Searching for: ${query}`);
    
    // Use the new Places API (New) Text Search endpoint
    const url = `https://places.googleapis.com/v1/places:searchText`;
    
    const requestBody = {
      textQuery: query,
      maxResultCount: 5
    };

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress'
      },
      body: JSON.stringify(requestBody)
    });

    const data = await response.json();
    console.log(`[GOOGLE PLACES] API Response Status: ${response.status}`);

    if (response.ok && data.places && data.places.length > 0) {
      const results = data.places.map((place: any) => ({
        placeId: place.id,
        name: place.displayName?.text || 'Unknown Place',
        address: place.formattedAddress || 'Address not available'
      }));
      
      console.log(`[GOOGLE PLACES] Found ${results.length} results`);
      return results;
    } else {
      console.log(`[GOOGLE PLACES] No results found or API error:`, data.error?.message || 'No places found');
      return [];
    }
  } catch (error) {
    console.error('Google Places API error:', error);
    return [];
  }
}

export async function getPlaceDetails(placeId: string): Promise<{
  placeId: string;
  name: string;
  address: string;
}> {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) {
    console.error('Google Maps API key not configured');
    throw new Error('Google Maps API key not configured');
  }

  try {
    console.log(`[GOOGLE PLACES] Getting place details for: ${placeId}`);
    
    // Use the new Places API (New) Get Place endpoint
    const url = `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`;
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': 'id,displayName,formattedAddress'
      }
    });

    const data = await response.json();
    console.log(`[GOOGLE PLACES] Details API Response Status: ${response.status}`);

    if (response.ok && data.id) {
      const result = {
        placeId: data.id,
        name: data.displayName?.text || 'Unknown Place',
        address: data.formattedAddress || 'Address not available'
      };
      
      console.log(`[GOOGLE PLACES] Retrieved details for: ${result.name}`);
      return result;
    } else {
      console.log(`[GOOGLE PLACES] Failed to get details:`, data.error?.message || 'Place not found');
      throw new Error(data.error?.message || 'Place not found');
    }
  } catch (error) {
    console.error('Google Places Details API error:', error);
    throw error;
  }
}

/**
 * CRITICAL: Generate the official Google review URL from Place ID
 * This is the core functionality that creates the direct review submission link
 */
export function buildWriteReviewUrl(placeId: string): string {
  return `https://search.google.com/local/writereview?placeid=${encodeURIComponent(placeId)}`;
}

/**
 * Extract Place ID from various Google Maps URL formats
 * Handles: google.com/maps, maps.app.goo.gl, etc.
 */
export function extractPlaceIdFromUrl(url: string): string | null {
  try {
    // Handle different Google Maps URL formats
    const patterns = [
      // Format 1: data=!4m... with place ID embedded
      /data=.*!1s(0x[a-fA-F0-9]+:0x[a-fA-F0-9]+)/,
      // Format 2: Direct place_id parameter
      /place_id=([^&]+)/,
      // Format 3: Embedded in path
      /place\/[^/]+\/@[^/]+\/data=.*!1s(0x[a-fA-F0-9]+:0x[a-fA-F0-9]+)/
    ];

    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) {
        return match[1];
      }
    }

    // If it's a short link, we'll need to resolve it first
    if (url.includes('maps.app.goo.gl') || url.includes('goo.gl')) {
      console.log('[DEV] Short Google Maps link detected - would need API resolution');
      // In production, this would resolve the short URL first
      return null;
    }

    return null;
  } catch (error) {
    console.error('Error extracting Place ID:', error);
    return null;
  }
}

/**
 * Convert any Google Maps URL to a Place ID if possible
 */
export function processGoogleMapsUrl(url: string): {
  isValid: boolean;
  placeId?: string;
  reviewUrl?: string;
  error?: string;
} {
  const placeId = extractPlaceIdFromUrl(url);
  
  if (!placeId) {
    return {
      isValid: false,
      error: 'Could not extract Place ID from this Google Maps URL. Please use the search function to find your business.'
    };
  }

  return {
    isValid: true,
    placeId,
    reviewUrl: buildWriteReviewUrl(placeId)
  };
}