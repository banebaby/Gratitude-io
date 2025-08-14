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
    
    // Try the newer Places API (New) first
    try {
      const newApiUrl = `https://places.googleapis.com/v1/places:searchText`;
      const requestBody = {
        textQuery: query,
        maxResultCount: 5
      };

      const newResponse = await fetch(newApiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress'
        },
        body: JSON.stringify(requestBody)
      });

      if (newResponse.ok) {
        const newData = await newResponse.json();
        if (newData.places && newData.places.length > 0) {
          const results = newData.places.map((place: any) => ({
            placeId: place.id,
            name: place.displayName?.text || 'Unknown Place',
            address: place.formattedAddress || 'Address not available'
          }));
          
          console.log(`[GOOGLE PLACES] New API - Found ${results.length} results`);
          return results;
        }
      } else {
        console.log(`[GOOGLE PLACES] New API failed, trying legacy API`);
      }
    } catch (newApiError) {
      console.log(`[GOOGLE PLACES] New API error, falling back to legacy:`, (newApiError as Error).message);
    }

    // Fallback to legacy API with Places API enabled
    const legacyUrl = `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${encodeURIComponent(query)}&key=${apiKey}`;
    
    const response = await fetch(legacyUrl);
    const data = await response.json();

    console.log(`[GOOGLE PLACES] Legacy API Status: ${data.status}`);

    if (data.status === 'OK' && data.results && data.results.length > 0) {
      const results = data.results.slice(0, 5).map((place: any) => ({
        placeId: place.place_id,
        name: place.name,
        address: place.formatted_address
      }));
      
      console.log(`[GOOGLE PLACES] Legacy API - Found ${results.length} results`);
      return results;
    } else if (data.status === 'REQUEST_DENIED') {
      console.error(`[GOOGLE PLACES] API Access Denied. Please enable Places API in Google Cloud Console.`);
      console.error(`[GOOGLE PLACES] Error: ${data.error_message}`);
      return [];
    } else {
      console.log(`[GOOGLE PLACES] No results: ${data.error_message || 'No places found'}`);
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
    
    // Try the newer Places API (New) first
    try {
      const newApiUrl = `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`;
      
      const newResponse = await fetch(newApiUrl, {
        method: 'GET',
        headers: {
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask': 'id,displayName,formattedAddress'
        }
      });

      if (newResponse.ok) {
        const newData = await newResponse.json();
        if (newData.id) {
          const result = {
            placeId: newData.id,
            name: newData.displayName?.text || 'Unknown Place',
            address: newData.formattedAddress || 'Address not available'
          };
          
          console.log(`[GOOGLE PLACES] New API - Retrieved details for: ${result.name}`);
          return result;
        }
      }
    } catch (newApiError) {
      console.log(`[GOOGLE PLACES] New API details failed, trying legacy API`);
    }

    // Fallback to legacy API
    const legacyUrl = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${encodeURIComponent(placeId)}&fields=place_id,name,formatted_address&key=${apiKey}`;
    
    const response = await fetch(legacyUrl);
    const data = await response.json();

    console.log(`[GOOGLE PLACES] Legacy Details API Status: ${data.status}`);

    if (data.status === 'OK' && data.result) {
      const result = {
        placeId: data.result.place_id,
        name: data.result.name,
        address: data.result.formatted_address
      };
      
      console.log(`[GOOGLE PLACES] Legacy API - Retrieved details for: ${result.name}`);
      return result;
    } else {
      console.log(`[GOOGLE PLACES] Failed to get details: ${data.error_message || 'Place not found'}`);
      throw new Error(data.error_message || 'Place not found');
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