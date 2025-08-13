import crypto from 'crypto';

// Template system for generating unique, non-redundant review suggestions
export interface ReviewTemplate {
  id: string;
  slots: {
    openers: string[];
    actor: string[];
    verbPhrases: string[];
    qualities: string[];
    context: string[];
    closers: string[];
    extras: string[];
  };
}

export interface GeneratedSuggestion {
  text: string;
  templateId: string;
  slotsUsed: Record<string, string>;
  hash: string;
}

const templates: ReviewTemplate[] = [
  {
    id: 'template_a',
    slots: {
      openers: ['Shoutout to', 'Big thanks to', 'Appreciate', 'Kudos for', 'Great service from'],
      actor: ['{staffName}', 'the valet team', 'the crew', 'the attendant', 'staff'],
      verbPhrases: ['for being', 'for staying', 'for providing', 'for the', 'for making it'],
      qualities: ['super friendly', 'quick and smooth', 'professional', 'courteous', 'detail-oriented', 'helpful'],
      context: ['pickup', 'drop-off', 'morning rush', 'evening event', 'hotel check-in', 'service'],
      closers: ['Made my day.', 'Would tip again.', 'Thanks!', 'Much appreciated.', 'Five stars.'],
      extras: ['car looked spotless', 'clear directions', 'easy payment', 'felt taken care of', 'smooth process']
    }
  },
  {
    id: 'template_b',
    slots: {
      openers: ['Service was', 'The team was', '{staffName} was', 'Overall experience was'],
      actor: ['{staffName}', 'the service', 'the team', 'everyone'],
      verbPhrases: ['was', 'provided', 'delivered', 'gave me'],
      qualities: ['excellent', 'outstanding', 'professional', 'friendly', 'efficient', 'careful'],
      context: ['today', 'during my visit', 'throughout', 'from start to finish'],
      closers: ['Highly recommend.', 'Will be back.', 'Thank you!', 'Great job.', 'Perfect service.'],
      extras: ['attention to detail', 'quick turnaround', 'professional attitude', 'exceeded expectations']
    }
  },
  {
    id: 'template_c',
    slots: {
      openers: ['Really impressed with', 'Fantastic job by', 'Amazing service from', 'Top-notch work by'],
      actor: ['{staffName}', 'the whole team', 'staff here', 'the crew'],
      verbPhrases: ['who handled', 'who took care of', 'who managed', 'who provided'],
      qualities: ['exceptional', 'careful', 'professional', 'thorough', 'efficient', 'friendly'],
      context: ['my request', 'everything', 'the service', 'my needs', 'the details'],
      closers: ['Couldn\'t be happier.', 'Exactly what I needed.', 'Outstanding!', 'Will recommend.'],
      extras: ['with a smile', 'beyond expectations', 'perfectly handled', 'seamless experience']
    }
  }
];

// Calculate 3-gram Jaccard similarity
function calculateJaccardSimilarity(text1: string, text2: string): number {
  const getTriGrams = (text: string): Set<string> => {
    const normalized = text.toLowerCase().replace(/[^a-z\s]/g, '');
    const trigrams = new Set<string>();
    for (let i = 0; i <= normalized.length - 3; i++) {
      trigrams.add(normalized.slice(i, i + 3));
    }
    return trigrams;
  };

  const trigrams1 = getTriGrams(text1);
  const trigrams2 = getTriGrams(text2);
  
  const intersection = new Set([...trigrams1].filter(x => trigrams2.has(x)));
  const union = new Set([...trigrams1, ...trigrams2]);
  
  return union.size === 0 ? 0 : intersection.size / union.size;
}

// Generate content hash
function generateHash(text: string): string {
  return crypto.createHash('sha256').update(text).digest('hex');
}

// Assembly functions for different templates
function assembleTemplateA(slots: Record<string, string>): string {
  return `${slots.openers} ${slots.actor} ${slots.verbPhrases} ${slots.qualities} during ${slots.context}. ${slots.closers}`;
}

function assembleTemplateB(slots: Record<string, string>): string {
  return `${slots.actor} ${slots.verbPhrases} ${slots.qualities}. ${slots.extras}. ${slots.closers}`;
}

function assembleTemplateC(slots: Record<string, string>): string {
  return `${slots.openers} ${slots.actor} ${slots.verbPhrases} ${slots.qualities} ${slots.context}. ${slots.closers}`;
}

const assemblyFunctions: Record<string, (slots: Record<string, string>) => string> = {
  template_a: assembleTemplateA,
  template_b: assembleTemplateB,
  template_c: assembleTemplateC,
};

// Generate a suggestion with uniqueness checks
export async function generateReviewSuggestion(
  options: {
    staffName?: string;
    rating: number;
    context?: string;
    maxAttempts?: number;
  },
  checkUniqueness: (hash: string, text: string) => Promise<boolean>
): Promise<GeneratedSuggestion | null> {
  const { staffName, rating, context = 'service', maxAttempts = 10 } = options;
  
  if (rating < 4) {
    // For low ratings, we don't generate positive suggestions
    return null;
  }

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    // Randomly select a template
    const template = templates[Math.floor(Math.random() * templates.length)];
    const assembleFunction = assemblyFunctions[template.id];
    
    if (!assembleFunction) continue;

    // Randomly select values for each slot
    const slotsUsed: Record<string, string> = {};
    
    for (const [slotName, slotValues] of Object.entries(template.slots)) {
      const randomValue = slotValues[Math.floor(Math.random() * slotValues.length)];
      slotsUsed[slotName] = randomValue.replace('{staffName}', staffName || 'the team');
    }

    // Assemble the suggestion
    const text = assembleFunction(slotsUsed);
    const hash = generateHash(text);

    // Check uniqueness
    const isUnique = await checkUniqueness(hash, text);
    
    if (isUnique) {
      return {
        text,
        templateId: template.id,
        slotsUsed,
        hash,
      };
    }
  }

  // If we couldn't generate a unique suggestion, return null
  return null;
}

// Validate similarity against recent suggestions
export function validateSimilarity(newText: string, recentSuggestions: string[]): boolean {
  const similarityThreshold = 0.7;
  
  for (const recent of recentSuggestions) {
    const similarity = calculateJaccardSimilarity(newText, recent);
    if (similarity >= similarityThreshold) {
      return false; // Too similar
    }
  }
  
  return true; // Unique enough
}

export { templates };