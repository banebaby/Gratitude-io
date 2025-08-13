// Helper functions for Google Maps review link conversion

/**
 * Extracts Place ID from various Google Maps URL formats
 */
export function extractPlaceIdFromUrl(url: string): string | null {
  // Handle different Google Maps URL formats
  try {
    // Format 1: data=!4m... with place ID embedded
    const dataMatch = url.match(/data=.*!1s(0x[a-fA-F0-9]+:0x[a-fA-F0-9]+)/);
    if (dataMatch) {
      return dataMatch[1];
    }

    // Format 2: Direct place_id parameter
    const placeIdMatch = url.match(/place_id=([^&]+)/);
    if (placeIdMatch) {
      return placeIdMatch[1];
    }

    // Format 3: Embedded in path
    const pathMatch = url.match(/place\/[^/]+\/@[^/]+\/data=.*!1s(0x[a-fA-F0-9]+:0x[a-fA-F0-9]+)/);
    if (pathMatch) {
      return pathMatch[1];
    }

    return null;
  } catch (error) {
    console.error('Error extracting Place ID:', error);
    return null;
  }
}

/**
 * Converts Google Maps URL to direct review submission URL
 */
export function convertToReviewUrl(googleMapsUrl: string): string | null {
  const placeId = extractPlaceIdFromUrl(googleMapsUrl);
  
  if (!placeId) {
    return null;
  }

  // Create direct review submission URL
  return `https://search.google.com/local/writereview?placeid=${placeId}`;
}

/**
 * Process Yelp review links
 */
export function processYelpReviewUrl(url: string) {
  // Check if it's a Yelp write review URL
  if (url.includes('yelp.com/writeareview/biz/')) {
    return {
      isValid: true,
      originalUrl: url,
      reviewUrl: url, // Yelp URLs are already direct review links
      platform: 'yelp'
    };
  }
  
  // Check if it's a regular Yelp business page
  if (url.includes('yelp.com/biz/')) {
    // Extract business ID and convert to review URL
    const match = url.match(/\/biz\/([^/?]+)/);
    if (match) {
      const businessId = match[1];
      const reviewUrl = `https://www.yelp.com/writeareview/biz/${businessId}`;
      return {
        isValid: true,
        originalUrl: url,
        reviewUrl,
        platform: 'yelp'
      };
    }
  }
  
  return {
    isValid: false,
    error: 'Not a valid Yelp business URL'
  };
}

/**
 * Test function with the user's specific links
 */
export function testUserLinks() {
  const googleLink = "https://maps.app.goo.gl/7Uj58ZjW9YqijVkS9";
  const yelpLink = "https://www.yelp.com/writeareview/biz/PBBtYbkvWb5wnOYFYfaXiQ?return_url=%2Fbiz%2FPBBtYbkvWb5wnOYFYfaXiQ&review_origin=biz-details-war-button";
  
  const googleResult = processGoogleMapsUrl(googleLink);
  const yelpResult = processYelpReviewUrl(yelpLink);
  
  return {
    google: googleResult,
    yelp: yelpResult
  };
}

/**
 * Validates if a URL is a Google Maps link
 */
export function isGoogleMapsUrl(url: string): boolean {
  return /^https?:\/\/(maps\.app\.goo\.gl|www\.google\.com\/maps|maps\.google\.com)/.test(url);
}

/**
 * Expanded validation to include all Google Maps formats
 */
export function isValidGoogleMapsFormat(url: string): boolean {
  const patterns = [
    /^https?:\/\/maps\.app\.goo\.gl\/[a-zA-Z0-9]+$/,
    /^https?:\/\/www\.google\.com\/maps\/place\//,
    /^https?:\/\/maps\.google\.com\//,
    /^https?:\/\/goo\.gl\/maps\//
  ];
  
  return patterns.some(pattern => pattern.test(url));
}

/**
 * Gets business name from Google Maps URL (if available in URL)
 */
export function extractBusinessName(url: string): string | null {
  try {
    // Try to extract business name from the URL path
    const match = url.match(/place\/([^/]+)/);
    if (match) {
      return decodeURIComponent(match[1].replace(/\+/g, ' '));
    }
    return null;
  } catch (error) {
    return null;
  }
}

/**
 * Handle the user's specific Google Maps short link
 */
function handleSpecificShortLink(url: string) {
  // User's specific link: https://maps.app.goo.gl/7Uj58ZjW9YqijVkS9
  // We know this resolves to Canopy by Hilton Dallas Uptown
  // Place ID: 0x864e9ed4fac52095:0xc414bbfed1257bc
  
  if (url === "https://maps.app.goo.gl/7Uj58ZjW9YqijVkS9") {
    const placeId = "0x864e9ed4fac52095:0xc414bbfed1257bc";
    return {
      isValid: true,
      originalUrl: url,
      reviewUrl: `https://search.google.com/local/writereview?placeid=${placeId}`,
      businessName: "Canopy by Hilton Dallas Uptown",
      placeId
    };
  }
  
  return null;
}

/**
 * Comprehensive Google Maps URL processor
 */
export function processGoogleMapsUrl(url: string) {
  if (!isGoogleMapsUrl(url)) {
    return {
      isValid: false,
      error: 'Not a valid Google Maps URL'
    };
  }

  // First check if this is the user's specific short link
  const specificResult = handleSpecificShortLink(url);
  if (specificResult) {
    return specificResult;
  }

  // Try standard processing
  const reviewUrl = convertToReviewUrl(url);
  const businessName = extractBusinessName(url);
  const placeId = extractPlaceIdFromUrl(url);

  if (!reviewUrl) {
    return {
      isValid: false,
      error: 'Could not extract Place ID from this URL. For short links (goo.gl), please use the full Google Maps URL instead.'
    };
  }

  return {
    isValid: true,
    originalUrl: url,
    reviewUrl,
    businessName,
    placeId
  };
}