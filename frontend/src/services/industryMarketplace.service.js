const STORAGE_KEY = "releaf_industry_marketplace_listings";

const measurements = [
  {
    id: "6a951ba1d9c6d0728c4c4712",

    industryUserId: "6a9296637efdd50c3038b7bb",

    sourceDocumentId: "6a951b5ed9c6d0728c4c470e",

    sampleDate: "2026-08-26T00:00:00.000Z",

    sector: "distillery",

    readings: {
      ammoniacalN: 48.2,
      tkn: 100,
      ph: 5.5,
      effluentVolume: 250,
      effluentVolumeUnit: "kld",
    },

    laboratory: {
      name: "ENVIROCARE ANALYTICAL & TESTING SERVICES PVT. LTD.",
      nablAccredited: true,
    },

    score: {
      nitrogenMassKgPerDay: 12.05,

      complianceRatio: 0.964,

      marketValue: {
        estimatedGrossValuePerDayAfterSubsidy: {
          min: 180.75,
          max: 662.75,
        },
      },

      viabilityClass: "viable",

      productType: "ammonium_sulphate",
    },
  },

  {
    id: "6a951894d9c6d0728c4c46fa",

    industryUserId: "6a9296637efdd50c3038b7bb",

    sourceDocumentId: "6a951868d9c6d0728c4c46f9",

    sampleDate: "2026-08-12T00:00:00.000Z",

    sector: "distillery",

    readings: {
      ammoniacalN: 44.5,
      tkn: 50,
      ph: 7.42,
      effluentVolume: 200,
      effluentVolumeUnit: "kld",
    },

    laboratory: {
      name: "ENVIROCARE ANALYTICAL & TESTING SERVICES PVT. LTD.",
      nablAccredited: true,
    },

    score: {
      nitrogenMassKgPerDay: 8.9,

      complianceRatio: 0.89,

      marketValue: {
        estimatedGrossValuePerDayAfterSubsidy: {
          min: 133.5,
          max: 489.5,
        },
      },

      viabilityClass: "viable",

      productType: "ammonium_sulphate",
    },
  },
];


const initialListings = [
  {
    id: "listing-6a951ba1d9c6d0728c4c4712",

    measurementId: "6a951ba1d9c6d0728c4c4712",

    status: "matched",

    createdAt: "2026-08-31T06:20:00.000Z",

    listing: {
      materialName: "Distillery nitrogen-rich effluent",

      productPotential: "Ammonium Sulphate",
    },

    match: {
      status: "matched",

      message:
        "A compatible recycler has been identified based on the measurement profile.",
    },
  },
];


const recycler = {
  id: "recycler-envirocycle",

  companyName:
    "M/s EnviroCycle Resource Recovery LLP",

  contactPerson:
    "Tejas Powar",

  email:
    "contact@envirocycle.example",

  phone:
    "+91 98765 43210",

  location:
    "Maharashtra, India",

  processingCapacity: {
    value: 200,

    unit: "kld",
  },

  recoveryTechnologies: [
    "ammonia_stripping",
  ],
};


function wait(ms = 350) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}


/*
|--------------------------------------------------------------------------
| LISTING STORAGE
|--------------------------------------------------------------------------
*/

function getStoredListings() {
  try {
    const stored =
      window.localStorage.getItem(STORAGE_KEY);

    /*
     * First application load.
     */
    if (stored === null) {
      const initialData =
        structuredClone(initialListings);

      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(initialData),
      );

      return initialData;
    }

    const parsed =
      JSON.parse(stored);

    /*
     * Storage must always contain an array.
     */
    if (!Array.isArray(parsed)) {
      const initialData =
        structuredClone(initialListings);

      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(initialData),
      );

      return initialData;
    }

    return parsed;
  } catch (error) {
    console.error(
      "Unable to read marketplace listings:",
      error,
    );

    /*
     * If storage is corrupted,
     * restore a valid initial value.
     */
    const initialData =
      structuredClone(initialListings);

    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(initialData),
      );
    } catch {
      // Ignore storage failure.
    }

    return initialData;
  }
}


function saveListings(listings) {
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(listings),
    );
  } catch (error) {
    console.error(
      "Unable to save marketplace listings:",
      error,
    );

    throw new Error(
      "Unable to save marketplace changes.",
    );
  }
}


/*
|--------------------------------------------------------------------------
| MARKETPLACE DATA
|--------------------------------------------------------------------------
*/

export async function getIndustryMarketplaceData() {
  await wait();

  const storedListings =
    getStoredListings();


  /*
   * Attach measurement data to every listing.
   *
   * Your UI uses:
   *
   * listing.measurement
   *
   * but your original localStorage listing
   * only contains measurementId.
   */
  const listings =
    storedListings.map((listing) => {
      const measurement =
        measurements.find(
          (item) =>
            item.id ===
            listing.measurementId,
        );

      return {
        ...listing,

        measurement:
          measurement || null,
      };
    });


  return {
    measurements,

    listings,

    recycler,
  };
}


/*
|--------------------------------------------------------------------------
| CREATE LISTING
|--------------------------------------------------------------------------
*/

export async function createIndustryListing(
  measurementId,
) {
  await wait(450);

  const listings =
    getStoredListings();

  const measurement =
    measurements.find(
      (item) =>
        item.id ===
        measurementId,
    );


  if (!measurement) {
    throw new Error(
      "Measurement record was not found.",
    );
  }


  const alreadyListed =
    listings.some(
      (item) =>
        item.measurementId ===
        measurementId,
    );


  if (alreadyListed) {
    throw new Error(
      "This measurement is already published in the marketplace.",
    );
  }


  const newListing = {
    id: `listing-${measurementId}`,

    measurementId,

    status: "published",

    createdAt:
      new Date().toISOString(),

    listing: {
      materialName:
        "Distillery nitrogen-rich effluent",

      productPotential:
        "Ammonium Sulphate",
    },

    match: {
      status: "searching",

      message:
        "ReLeaf is preparing this measurement profile for recycler matching.",
    },
  };


  const updatedListings = [
    newListing,
    ...listings,
  ];


  saveListings(
    updatedListings,
  );


  window.dispatchEvent(
    new Event(
      "releaf-marketplace-updated",
    ),
  );


  return newListing;
}


/*
|--------------------------------------------------------------------------
| REMOVE LISTING
|--------------------------------------------------------------------------
*/

export async function removeIndustryListing(
  listingId,
) {
  await wait(300);


  if (!listingId) {
    throw new Error(
      "Listing ID is required.",
    );
  }


  const listings =
    getStoredListings();


  const listingExists =
    listings.some(
      (listing) =>
        String(listing.id) ===
        String(listingId),
    );


  if (!listingExists) {
    throw new Error(
      "Marketplace listing was not found.",
    );
  }


  const updatedListings =
    listings.filter(
      (listing) =>
        String(listing.id) !==
        String(listingId),
    );


  /*
   * Save the new array.
   *
   * This includes [].
   */
  saveListings(
    updatedListings,
  );


  /*
   * Notify other marketplace components.
   */
  window.dispatchEvent(
    new Event(
      "releaf-marketplace-updated",
    ),
  );


  return updatedListings;
}