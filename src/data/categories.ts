export interface GlobalCategory {
  id: string;
  name: string;
  group:
    | 'Governance & Public'
    | 'Business & Finance'
    | 'Technology & Science'
    | 'Health & Education'
    | 'Environment & Society'
    | 'Media & Culture'
    | 'Lifestyle & Future';
  subcategories: string[];
  tags: string[];
  featured?: boolean;
  restricted?: boolean;
  archived?: boolean;
  complianceNote?: string;
}

/**
 * Comprehensive 42-category global taxonomy manageable by Master Super Admin.
 */
export const GLOBAL_CATEGORIES: GlobalCategory[] = [
  {
    id: 'politics-governance',
    name: 'Politics and Governance',
    group: 'Governance & Public',
    subcategories: ['Elections', 'Public Policy', 'Parliament & Law', 'Civic Reform'],
    tags: ['Governance', 'Policy', 'Democracy'],
    featured: true,
    complianceNote: 'Political campaigns require verified identity & full sponsorship disclosure.',
  },
  { id: 'government-services', name: 'Government and Public Services', group: 'Governance & Public', subcategories: ['Municipal Services', 'E-Governance', 'Taxation', 'Public Safety'], tags: ['Civic', 'CitizenFeedback'] },
  { id: 'economy-business', name: 'Economy and Business', group: 'Business & Finance', subcategories: ['Startups', 'Macroeconomics', 'Trade', 'SMEs'], tags: ['Economy', 'Markets'], featured: true },
  { id: 'banking-finance', name: 'Banking and Finance', group: 'Business & Finance', subcategories: ['Retail Banking', 'UPI & Payments', 'Insurance', 'Investing'], tags: ['Finance', 'FinTech'] },
  {
    id: 'crypto-bitcoin',
    name: 'Cryptocurrency and Bitcoin',
    group: 'Business & Finance',
    subcategories: ['Bitcoin', 'Digital Assets', 'Web3 Regulation', 'CBDCs'],
    tags: ['Bitcoin', 'DigitalAssets'],
    complianceNote: 'Subject to regional financial advertising restrictions. Not financial advice.',
  },
  { id: 'tech-innovation', name: 'Technology and Innovation', group: 'Technology & Science', subcategories: ['Consumer Tech', 'Cloud & SaaS', 'Cybersecurity', 'Semiconductors'], tags: ['Tech', 'Innovation'], featured: true },
  { id: 'artificial-intelligence', name: 'Artificial Intelligence', group: 'Technology & Science', subcategories: ['Generative AI', 'AI Safety', 'AI Regulation', 'Agents'], tags: ['AI', 'GenAI', 'Ethics'], featured: true },
  { id: 'robotics-automation', name: 'Robotics and Automation', group: 'Technology & Science', subcategories: ['Industrial Robotics', 'Humanoids', 'Autonomous Systems', 'Drones'], tags: ['Robotics', 'Automation'] },
  { id: 'space-astronomy', name: 'Space and Astronomy', group: 'Technology & Science', subcategories: ['Launch Tech', 'Lunar & Mars', 'Satellites', 'Deep Space'], tags: ['Space', 'Aerospace'] },
  { id: 'science-research', name: 'Science and Research', group: 'Technology & Science', subcategories: ['Physics', 'Chemistry', 'Open Science', 'Peer Review'], tags: ['Science', 'Research'] },
  { id: 'biology-biotech', name: 'Biology and Biotechnology', group: 'Technology & Science', subcategories: ['Genomics', 'Synthetic Biology', 'Microbiology', 'Bioethics'], tags: ['Biotech', 'LifeScience'] },
  {
    id: 'medical-healthcare',
    name: 'Medical and Healthcare',
    group: 'Health & Education',
    subcategories: ['Hospital Care', 'Mental Wellness', 'Telemedicine', 'Public Health'],
    tags: ['Healthcare', 'PublicHealth'],
    complianceNote: 'Opinion polls are not clinical evidence. Do not collect sensitive patient data.',
  },
  {
    id: 'medicine-pharma',
    name: 'Medicine and Pharmaceuticals',
    group: 'Health & Education',
    subcategories: ['Drug Safety', 'Vaccines', 'Generic Medicines', 'Clinical Awareness'],
    tags: ['Medicine', 'Pharma'],
    complianceNote: 'No misleading medical claims or prescription promotion permitted.',
  },
  { id: 'education-learning', name: 'Education and Learning', group: 'Health & Education', subcategories: ['K-12', 'EdTech', 'Skill Development', 'Vocational'], tags: ['Education', 'Learning'] },
  { id: 'universities-research', name: 'Universities and Research', group: 'Health & Education', subcategories: ['Campus Life', 'Admissions', 'Faculty', 'Alumni'], tags: ['Universities', 'Academia'] },
  { id: 'environment-climate', name: 'Environment and Climate', group: 'Environment & Society', subcategories: ['Climate Action', 'Air Quality', 'Water Conservation', 'Biodiversity'], tags: ['Climate', 'Environment'], featured: true },
  { id: 'sustainability-energy', name: 'Sustainability and Energy', group: 'Environment & Society', subcategories: ['Solar & Wind', 'Nuclear', 'Green Hydrogen', 'Circular Economy'], tags: ['CleanEnergy', 'ESG'] },
  { id: 'social-welfare', name: 'Social Welfare', group: 'Environment & Society', subcategories: ['NGO Impact', 'Poverty Relief', 'Accessibility', 'Food Security'], tags: ['SocialImpact', 'NGO'] },
  { id: 'society-community', name: 'Society and Community', group: 'Environment & Society', subcategories: ['Urban Life', 'Neighborhoods', 'Volunteering', 'Civic Trust'], tags: ['Community', 'Society'] },
  { id: 'human-rights-equality', name: 'Human Rights and Equality', group: 'Environment & Society', subcategories: ['Gender Equality', 'Digital Rights', 'Inclusion', 'Labor Rights'], tags: ['Rights', 'Equality'] },
  { id: 'international-relations', name: 'International Relations', group: 'Governance & Public', subcategories: ['Diplomacy', 'Global Trade', 'Security', 'Development'], tags: ['GlobalAffairs', 'Diplomacy'] },
  { id: 'countries-global-orgs', name: 'Countries and Global Organizations', group: 'Governance & Public', subcategories: ['UN & Multilateral', 'Regional Unions', 'Nation Branding', 'Summits'], tags: ['GlobalOrgs', 'World'] },
  { id: 'news-current-affairs', name: 'News and Current Affairs', group: 'Media & Culture', subcategories: ['Breaking Pulse', 'Media Trust', 'Fact-Checking', 'Journalism'], tags: ['News', 'CurrentAffairs'] },
  { id: 'entertainment-cinema', name: 'Entertainment and Cinema', group: 'Media & Culture', subcategories: ['Films', 'Streaming OTT', 'TV Series', 'Pop Culture'], tags: ['Cinema', 'Entertainment'], featured: true },
  { id: 'music-arts', name: 'Music and Performing Arts', group: 'Media & Culture', subcategories: ['Concerts', 'Streaming Music', 'Indie Artists', 'Theatre'], tags: ['Music', 'Arts'] },
  { id: 'sports-fitness', name: 'Sports and Fitness', group: 'Lifestyle & Future', subcategories: ['Cricket', 'Football', 'Olympics', 'Running & Gym'], tags: ['Sports', 'Fitness'] },
  { id: 'gaming-esports', name: 'Gaming and Esports', group: 'Media & Culture', subcategories: ['Console & PC', 'Mobile Gaming', 'Esports', 'Game Design'], tags: ['Gaming', 'Esports'], featured: true },
  { id: 'fashion-lifestyle', name: 'Fashion and Lifestyle', group: 'Lifestyle & Future', subcategories: ['Streetwear', 'Sustainable Fashion', 'Beauty', 'Minimalism'], tags: ['Fashion', 'Lifestyle'] },
  { id: 'food-culture', name: 'Food and Culture', group: 'Lifestyle & Future', subcategories: ['Cuisine', 'Food Delivery', 'Heritage', 'Festivals'], tags: ['Food', 'Culture'] },
  { id: 'travel-tourism', name: 'Travel and Tourism', group: 'Lifestyle & Future', subcategories: ['Destinations', 'Airlines', 'Eco-Tourism', 'Hospitality'], tags: ['Travel', 'Tourism'] },
  { id: 'consumer-products', name: 'Consumer Products', group: 'Business & Finance', subcategories: ['Smartphones', 'Appliances', 'Packaging', 'Product Reviews'], tags: ['Products', 'Consumer'] },
  { id: 'shopping-retail', name: 'Shopping and Retail', group: 'Business & Finance', subcategories: ['E-Commerce', 'Quick Commerce', 'Local Stores', 'Pricing'], tags: ['Retail', 'Shopping'] },
  { id: 'real-estate-housing', name: 'Real Estate and Housing', group: 'Business & Finance', subcategories: ['Rent vs Buy', 'Smart Homes', 'Affordable Housing', 'Commercial'], tags: ['RealEstate', 'Housing'] },
  { id: 'employment-careers', name: 'Employment and Careers', group: 'Business & Finance', subcategories: ['Hybrid Work', 'Hiring Trends', 'Upskilling', 'Freelance'], tags: ['Careers', 'FutureOfWork'] },
  { id: 'agriculture-rural', name: 'Agriculture and Rural Development', group: 'Environment & Society', subcategories: ['AgriTech', 'Crop Markets', 'Irrigation', 'Rural Infrastructure'], tags: ['Agriculture', 'AgriTech'] },
  { id: 'transportation-mobility', name: 'Transportation and Mobility', group: 'Environment & Society', subcategories: ['Electric Vehicles', 'Metro & Rail', 'Aviation', 'Traffic'], tags: ['Mobility', 'EV'] },
  { id: 'infrastructure-smart-cities', name: 'Infrastructure and Smart Cities', group: 'Governance & Public', subcategories: ['Roads & Bridges', 'Urban Planning', 'Digital Twin', 'Waste Mgmt'], tags: ['SmartCities', 'Infra'] },
  { id: 'digital-social-media', name: 'Digital Media and Social Media', group: 'Media & Culture', subcategories: ['Creator Economy', 'Privacy', 'Algorithms', 'Short Video'], tags: ['SocialMedia', 'Creators'] },
  { id: 'youth-gen-z', name: 'Youth and Gen Z', group: 'Lifestyle & Future', subcategories: ['Student Voices', 'Creator Trends', 'Digital Wellbeing', 'First Jobs'], tags: ['GenZ', 'Youth'], featured: true },
  { id: 'family-community-life', name: 'Family and Community Life', group: 'Lifestyle & Future', subcategories: ['Parenting', 'Elder Care', 'Work-Life Balance', 'Pets'], tags: ['Family', 'Wellbeing'] },
  { id: 'personal-development', name: 'Personal Development', group: 'Lifestyle & Future', subcategories: ['Productivity', 'Reading', 'Financial Habits', 'Mindfulness'], tags: ['Growth', 'Habits'] },
  { id: 'innovation-future', name: 'Innovation and Future Trends', group: 'Lifestyle & Future', subcategories: ['2030 Predictions', 'Future Cities', 'Longevity', 'Quantum Tech'], tags: ['FutureTrends', '2030'] },
];

export const CATEGORY_NAMES: string[] = GLOBAL_CATEGORIES.map((c) => c.name);
