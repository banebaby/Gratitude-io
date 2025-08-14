/**
 * Google Maps API integration for Place ID lookup and review URL generation
 */

// For development - we'll handle Place ID extraction from URLs since no API key is available
export async function searchPlacesByText(query: string): Promise<Array<{
  placeId: string;
  name: string;
  address: string;
}>> {
  // Since we don't have a Google API key in development, we'll return mock results
  // In production, this would use the Google Places API
  console.log(`[DEV] Searching Google Places for: ${query}`);
  
  // Mock some realistic results for testing
  return [
    {
      placeId: `dev_place_${Date.now()}_1`,
      name: query.split(' ')[0] + ' Business',
      address: '123 Main St, City, State 12345'
    },
    {
      placeId: `dev_place_${Date.now()}_2`, 
      name: query + ' Location',
      address: '456 Oak Ave, City, State 12345'
    }
  ];
}

export async function getPlaceDetails(placeId: string): Promise<{
  placeId: string;
  name: string;
  address: string;
}> {
  // In production this would call Google Places API
  console.log(`[DEV] Getting place details for: ${placeId}`);
  
  return {
    placeId,
    name: 'Business Name',
    address: '123 Business St, City, State 12345'
  };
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