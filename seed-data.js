const INITIAL_NOTICES = [
  {
    id: "notice-1",
    title: "Girls' Boarding Room near Moratuwa University (UoM)",
    type: "bodim",
    rent: 8500,
    keyMoney: 3, // 3 months
    gender: "girls",
    hub: "uom",
    location: "Katubedda, Moratuwa (5 mins walk to campus)",
    bedrooms: 1, // shared bed space
    bathrooms: 2, // shared
    size: 280,
    amenities: ["Wi-Fi", "Water & Electricity Included", "Furnished", "Attached Bathroom", "Meals Provided (Optional)"],
    contactName: "Mrs. Jayasinghe",
    contactPhone: "+94 77 123 4567",
    contactEmail: "jayasinghe.boarding@gmail.com",
    description: "Highly secure, comfortable boarding room for female students of the University of Moratuwa. Located in a quiet, respectable neighborhood just 500m from the university back gate. Study tables, beds, and cupboards are provided. Water and electricity bills are included in the monthly rent. Highly recommended for first-year undergraduates.",
    image: "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=800&q=80",
    images: [
      "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1507089947368-19c1da9775ae?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=800&q=80"
    ],
    isSeed: true,
    createdAt: new Date().toISOString()
  },
  {
    id: "notice-2",
    title: "Modern 1-Bedroom Annex in Nugegoda for Professionals",
    type: "annex",
    rent: 28000,
    keyMoney: 5,
    gender: "any",
    hub: "usj",
    location: "High Level Road, Nugegoda (Near Wijerama)",
    bedrooms: 1,
    bathrooms: 1,
    size: 650,
    amenities: ["Parking", "Attached Bathroom", "Private Pantry/Kitchen", "Air Conditioning", "Pet Friendly"],
    contactName: "Mr. Samantha Perera",
    contactPhone: "+94 71 890 1234",
    contactEmail: "sam.perera@gmail.com",
    description: "Spacious, newly built private annex with a separate entrance. Ideal for young working professionals or a married couple. Features a cozy living area, bedroom, attached bathroom, and kitchen/pantry with fitted cupboards. Located 10 mins away from USJ campus and Nugegoda town. Easy access to supermarkets and bus routes.",
    image: "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=800&q=80",
    images: [
      "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=800&q=80"
    ],
    isSeed: true,
    createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "notice-3",
    title: "Boys' Shared Boarding Room near Kelaniya University",
    type: "shared-room",
    rent: 6500,
    keyMoney: 2,
    gender: "boys",
    hub: "uok",
    location: "Dalugama, Kelaniya (Near Thorana Junction)",
    bedrooms: 1, // shared space
    bathrooms: 1,
    size: 200,
    amenities: ["Wi-Fi", "Water & Electricity Included", "Furnished", "Parking"],
    contactName: "Uncle Gunapala",
    contactPhone: "+94 76 345 6789",
    contactEmail: "gunapala.k@yahoo.com",
    description: "Budget-friendly shared room for male students or working boys. 3 boys per room. Beds, mattresses, and table/chairs are provided. Very close to University of Kelaniya (approx 800m). Calm environment, home cooked meals can be arranged on request. 2 months key money expected.",
    image: "https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=800&q=80",
    images: [
      "https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1493809842364-78817add7ffb?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80"
    ],
    isSeed: true,
    createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "notice-4",
    title: "Executive Single Room in Colombo 03 (Bambalapitiya)",
    type: "single-room",
    rent: 32000,
    keyMoney: 4,
    gender: "any",
    hub: "colombo-jobs",
    location: "Galle Road, Colombo 03 (Seaside)",
    bedrooms: 1,
    bathrooms: 1,
    size: 450,
    amenities: ["Wi-Fi", "Air Conditioning", "Attached Bathroom", "Gym", "Furnished", "Elevator", "Laundry Room"],
    contactName: "Rohan De Silva",
    contactPhone: "+94 72 456 7890",
    contactEmail: "rohan.ds@colomboproperty.lk",
    description: "Premium single room inside a modern apartment building. Ideal for executives working in Colombo Fort, Kollupitiya, or Bambalapitiya. Features air conditioning, hot water bathroom, balcony with side sea views, and absolute privacy. Fully furnished with high-speed fiber Wi-Fi. Safe parking available.",
    image: "https://images.unsplash.com/photo-1505691938895-1758d7feb511?auto=format&fit=crop&w=800&q=80",
    images: [
      "https://images.unsplash.com/photo-1505691938895-1758d7feb511?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1540518614846-7eded433c457?auto=format&fit=crop&w=800&q=80"
    ],
    isSeed: true,
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "notice-5",
    title: "Girls' Boarding Annex close to SLIIT Malabe",
    type: "annex",
    rent: 20000,
    keyMoney: 3,
    gender: "girls",
    hub: "sliit",
    location: "Kaduwela Road, Malabe (Near SLIIT Campus)",
    bedrooms: 1,
    bathrooms: 1,
    size: 500,
    amenities: ["Wi-Fi", "Attached Bathroom", "Furnished", "Private Pantry/Kitchen", "Parking"],
    contactName: "Mrs. Alwis",
    contactPhone: "+94 77 987 6543",
    contactEmail: "alwis.malabe@outlook.com",
    description: "Safe and secure annex for two female SLIIT students to share. Includes a spacious bedroom, study corner, bathroom, and a kitchen area to cook. Separate utility meters for electricity. Highly secure with boundary walls and CCTV. Just 1km from SLIIT campus with regular shuttle access.",
    image: "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=800&q=80",
    images: [
      "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=800&q=80"
    ],
    isSeed: true,
    createdAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "notice-6",
    title: "Single Room for Male Professional in Malabe (IT Hub)",
    type: "single-room",
    rent: 14000,
    keyMoney: 2,
    gender: "boys",
    hub: "sliit",
    location: "Pittugala, Malabe (Near Millennium IT/SLIIT)",
    bedrooms: 1,
    bathrooms: 1,
    size: 350,
    amenities: ["Wi-Fi", "Attached Bathroom", "Furnished", "Water & Electricity Included", "Parking"],
    contactName: "Nalin Kumara",
    contactPhone: "+94 70 222 3344",
    contactEmail: "nalin.kumara@it-jobs.lk",
    description: "Fully furnished upstairs room with separate entrance for a male working professional. Conveniently located near SLIIT and the Malabe IT hub. Rent includes high-speed Wi-Fi, water, and electricity. Features attached bathroom and balcony access. Peaceful and clean home environment.",
    image: "https://images.unsplash.com/photo-1507089947368-19c1da9775ae?auto=format&fit=crop&w=800&q=80",
    images: [
      "https://images.unsplash.com/photo-1507089947368-19c1da9775ae?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80"
    ],
    isSeed: true,
    createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString()
  }
];

// Curated stock photos of boarding houses and annexes in Sri Lanka context
const PRESET_IMAGES = [
  {
    url: "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=800&q=80",
    name: "Cozy Student Bed Space"
  },
  {
    url: "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=800&q=80",
    name: "Minimalist Annex Lounge"
  },
  {
    url: "https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=800&q=80",
    name: "Shared Room Setup"
  },
  {
    url: "https://images.unsplash.com/photo-1505691938895-1758d7feb511?auto=format&fit=crop&w=800&q=80",
    name: "Executive Single Bedroom"
  },
  {
    url: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80",
    name: "Suburban Annex Exterior"
  },
  {
    url: "https://images.unsplash.com/photo-1507089947368-19c1da9775ae?auto=format&fit=crop&w=800&q=80",
    name: "Quiet Study Room"
  },
  {
    url: "https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=800&q=80",
    name: "Upstairs Annex Room"
  },
  {
    url: "https://images.unsplash.com/photo-1493809842364-78817add7ffb?auto=format&fit=crop&w=800&q=80",
    name: "Studio Boarding Space"
  }
];
