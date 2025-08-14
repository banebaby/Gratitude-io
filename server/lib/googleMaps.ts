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
    
    // STEP 1: Try Places API (New) - Most comprehensive for business search
    try {
      const placesUrl = `https://places.googleapis.com/v1/places:searchText`;
      const placesBody = {
        textQuery: query,
        maxResultCount: 5
      };

      const placesResponse = await fetch(placesUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress'
        },
        body: JSON.stringify(placesBody)
      });

      if (placesResponse.ok) {
        const placesData = await placesResponse.json();
        if (placesData.places && placesData.places.length > 0) {
          const results = placesData.places.map((place: any) => ({
            placeId: place.id,
            name: place.displayName?.text || 'Unknown Place',
            address: place.formattedAddress || 'Address not available'
          }));
          
          console.log(`[GOOGLE PLACES] New API - Found ${results.length} results`);
          return results;
        }
      } else {
        const error = await placesResponse.json();
        console.log(`[GOOGLE PLACES] New API failed (${placesResponse.status}):`, error.error?.message);
      }
    } catch (placesError) {
      console.log(`[GOOGLE PLACES] New API error:`, (placesError as Error).message);
    }

    // STEP 2: Try Legacy Places API Text Search
    try {
      const legacyUrl = `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${encodeURIComponent(query)}&key=${apiKey}`;
      
      const legacyResponse = await fetch(legacyUrl);
      const legacyData = await legacyResponse.json();

      console.log(`[GOOGLE PLACES] Legacy API Status: ${legacyData.status}`);

      if (legacyData.status === 'OK' && legacyData.results && legacyData.results.length > 0) {
        const results = legacyData.results.slice(0, 5).map((place: any) => ({
          placeId: place.place_id,
          name: place.name,
          address: place.formatted_address
        }));
        
        console.log(`[GOOGLE PLACES] Legacy API - Found ${results.length} results`);
        return results;
      } else {
        console.log(`[GOOGLE PLACES] Legacy API failed:`, legacyData.error_message);
      }
    } catch (legacyError) {
      console.log(`[GOOGLE PLACES] Legacy API error:`, (legacyError as Error).message);
    }

    // STEP 3: Try Geocoding API as final fallback
    try {
      const geocodeUrl = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(query)}&key=${apiKey}`;
      
      const geocodeResponse = await fetch(geocodeUrl);
      const geocodeData = await geocodeResponse.json();

      console.log(`[GOOGLE GEOCODE] API Status: ${geocodeData.status}`);

      if (geocodeData.status === 'OK' && geocodeData.results && geocodeData.results.length > 0) {
        const results = geocodeData.results.slice(0, 5).map((place: any) => {
          // Extract business name from address components
          const addressComponents = place.address_components || [];
          let businessName = query;
          
          const establishment = addressComponents.find((comp: any) => 
            comp.types.includes('establishment') || comp.types.includes('point_of_interest')
          );
          
          if (establishment) {
            businessName = establishment.long_name;
          } else {
            const firstPart = place.formatted_address.split(',')[0];
            if (firstPart && firstPart.toLowerCase().includes(query.toLowerCase().split(' ')[0])) {
              businessName = firstPart;
            }
          }

          return {
            placeId: place.place_id,
            name: businessName,
            address: place.formatted_address
          };
        });
        
        console.log(`[GOOGLE GEOCODE] Found ${results.length} results`);
        return results;
      } else {
        console.log(`[GOOGLE GEOCODE] Failed:`, geocodeData.error_message);
      }
    } catch (geocodeError) {
      console.log(`[GOOGLE GEOCODE] Error:`, (geocodeError as Error).message);
    }

    // If all APIs fail, log comprehensive error message
    console.error(`[GOOGLE PLACES] All Google APIs failed. Please ensure the following APIs are enabled in Google Cloud Console:
    1. Places API (New)
    2. Places API (Legacy) 
    3. Geocoding API
    
    Visit: https://console.cloud.google.com/apis/dashboard`);
    
    return [];

  } catch (error) {
    console.error('Google Places search error:', error);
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