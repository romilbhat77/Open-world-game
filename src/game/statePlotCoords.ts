import { CivicBuildingSpec, getCivicBuildingsForState } from './civicBuildingsCatalog';
import { CommerceBuildingSpec, getCommerceBuildingsForState } from './commerceBuildingsCatalog';
import { IndianStateDef, OCEAN_START_Z } from './indiaStates';

export interface CivicPlacementPlot {
  dx: number;
  dz: number;
  yaw: number;
}

export interface CommercePlacementPlot {
  dx: number;
  dz: number;
  yaw: number;
  worldAbs?: boolean;
  waterY?: number;
}

export function getCivicPlotsForState(
  stateId: string,
): Array<{ spec: CivicBuildingSpec; dx: number; dz: number; yaw: number }> {
  const specs = getCivicBuildingsForState(stateId);
  const slotMap: Record<string, CivicPlacementPlot> = {
    // Sector A: North-West Education & Cultural Quarter
    college_university: { dx: -440, dz: -410, yaw: 0 },
    museum: { dx: -310, dz: -410, yaw: 0 },
    library: { dx: -520, dz: -315, yaw: Math.PI / 2 },
    art_gallery: { dx: -440, dz: -315, yaw: 0 },
    cultural_center: { dx: -340, dz: -315, yaw: 0 },

    // Sector B: North-East Sports & Recreation Complex
    stadium: { dx: 440, dz: -405, yaw: 0 },
    indoor_sports_hall: { dx: 295, dz: -335, yaw: 0 },
    swimming_pool: { dx: 295, dz: -425, yaw: 0 },
    cricket_pavilion: { dx: 440, dz: -285, yaw: 0 },

    // Sector C: Far North Civic & Sacred Boulevard
    district_court: { dx: -155, dz: -415, yaw: 0 },
    government_office: { dx: -45, dz: -415, yaw: 0 },
    town_hall: { dx: 65, dz: -415, yaw: 0 },
    municipal_office: { dx: 155, dz: -415, yaw: 0 },
    buddhist_monastery: { dx: -110, dz: -330, yaw: 0 },
    gurdwara: { dx: 120, dz: -325, yaw: 0 },

    // Sector D: West Avenue Health & Community Strip
    hospital: { dx: -455, dz: -115, yaw: 0 },
    clinic: { dx: -325, dz: -145, yaw: 0 },
    diagnostic_lab: { dx: -325, dz: -85, yaw: 0 },
    pharmacy: { dx: -275, dz: -75, yaw: 0 },
    dispensary: { dx: -275, dz: -120, yaw: 0 },
    veterinary_clinic: { dx: -535, dz: -215, yaw: 0 },
    primary_school: { dx: -395, dz: -225, yaw: 0 },

    // Sector E: East Avenue Services, Schools & Worship
    secondary_school: { dx: 445, dz: -155, yaw: 0 },
    police_station: { dx: 310, dz: -155, yaw: 0 },
    fire_station: { dx: 310, dz: -80, yaw: 0 },
    post_office: { dx: 395, dz: -75, yaw: 0 },
    bank_branch: { dx: 465, dz: -75, yaw: 0 },
    coaching_center: { dx: 530, dz: -75, yaw: 0 },
    kindergarten: { dx: 530, dz: -155, yaw: 0 },
    gym: { dx: 295, dz: -225, yaw: 0 },

    // Sector F: South-West Coastal Entertainment & Heritage
    cinema: { dx: -465, dz: 115, yaw: Math.PI },
    theatre: { dx: -465, dz: 185, yaw: Math.PI },
    madrasa: { dx: -380, dz: 65, yaw: Math.PI },
    shrine_dargah: { dx: -535, dz: 115, yaw: Math.PI / 2 },

    // Sector G: South-East Boulevard & Waterfront Civic Strip
    mosque: { dx: 315, dz: 115, yaw: Math.PI },
    hindu_temple: { dx: 430, dz: 115, yaw: Math.PI },
    church: { dx: 525, dz: 115, yaw: Math.PI },
  };

  if (stateId === 'jk') {
    const jkOverrides: Record<string, CivicPlacementPlot> = {
      stadium: { dx: 760, dz: -330, yaw: 0 },
      hospital: { dx: -760, dz: -160, yaw: 0 },
      college_university: { dx: 740, dz: -120, yaw: 0 },
      district_court: { dx: -740, dz: 95, yaw: Math.PI },
      cinema: { dx: 320, dz: -310, yaw: 0 },
      theatre: { dx: 430, dz: -310, yaw: 0 },
      museum: { dx: -320, dz: -310, yaw: 0 },
      primary_school: { dx: 320, dz: -195, yaw: 0 },
      secondary_school: { dx: 430, dz: -195, yaw: 0 },
      madrasa: { dx: 225, dz: -185, yaw: 0 },
      coaching_center: { dx: 310, dz: -95, yaw: 0 },
      kindergarten: { dx: 390, dz: -95, yaw: 0 },
      library: { dx: -260, dz: -210, yaw: 0 },
      government_office: { dx: -380, dz: -90, yaw: 0 },
      municipal_office: { dx: -470, dz: -90, yaw: 0 },
      police_station: { dx: -450, dz: -210, yaw: 0 },
      fire_station: { dx: -560, dz: -210, yaw: 0 },
      post_office: { dx: -340, dz: 85, yaw: Math.PI },
      bank_branch: { dx: -250, dz: 85, yaw: Math.PI },
      town_hall: { dx: -220, dz: -310, yaw: 0 },
      clinic: { dx: 1380, dz: -135, yaw: 0 },
      dispensary: { dx: 1450, dz: -135, yaw: 0 },
      pharmacy: { dx: 1510, dz: -135, yaw: 0 },
      diagnostic_lab: { dx: 1380, dz: 115, yaw: Math.PI },
      veterinary_clinic: { dx: 1460, dz: 115, yaw: Math.PI },
      gym: { dx: 1620, dz: -135, yaw: 0 },
      indoor_sports_hall: { dx: 1620, dz: -255, yaw: 0 },
      swimming_pool: { dx: 1480, dz: -255, yaw: 0 },
      cricket_pavilion: { dx: 1350, dz: -255, yaw: 0 },
      mosque: { dx: 2240, dz: -145, yaw: 0 },
      hindu_temple: { dx: 2350, dz: -145, yaw: 0 },
      gurdwara: { dx: 2240, dz: -265, yaw: 0 },
      church: { dx: 2360, dz: -265, yaw: 0 },
      shrine_dargah: { dx: 2240, dz: 115, yaw: Math.PI },
      art_gallery: { dx: 2350, dz: 115, yaw: Math.PI },
      cultural_center: { dx: 2140, dz: 125, yaw: Math.PI },
    };
    return specs.map((spec) => {
      const p = jkOverrides[spec.id] ?? slotMap[spec.id] ?? { dx: 600, dz: -380, yaw: 0 };
      return { spec, dx: p.dx, dz: p.dz, yaw: p.yaw };
    });
  }

  return specs.map((spec, idx) => {
    const p = slotMap[spec.id] ?? {
      dx: -480 + (idx % 6) * 190,
      dz: 340 + Math.floor(idx / 6) * 75,
      yaw: Math.PI,
    };
    return { spec, dx: p.dx, dz: p.dz, yaw: p.yaw };
  });
}

export function getCommercePlotsForState(
  state: IndianStateDef,
): Array<{ spec: CommerceBuildingSpec; plot: CommercePlacementPlot }> {
  const specs = getCommerceBuildingsForState(state.id, state.hasCoast, Boolean(state.hasMetro));
  const slotMap: Record<string, CommercePlacementPlot> = {
    shopping_mall: { dx: -560, dz: -630, yaw: 0 },
    it_park: { dx: -280, dz: -630, yaw: 0 },
    airport_terminal_osm: { dx: 15, dz: -630, yaw: 0 },
    railway_station_osm: { dx: 320, dz: -630, yaw: 0 },
    bus_station: { dx: 590, dz: -630, yaw: 0 },

    factory: { dx: -560, dz: -885, yaw: 0 },
    warehouse: { dx: -300, dz: -885, yaw: 0 },
    cold_storage: { dx: -50, dz: -885, yaw: 0 },
    exhibition_center: { dx: 225, dz: -885, yaw: 0 },
    event_ground: { dx: 525, dz: -885, yaw: 0 },

    company_office: { dx: -580, dz: -758, yaw: 0 },
    coworking_space: { dx: -435, dz: -758, yaw: 0 },
    newspaper_office: { dx: -285, dz: -758, yaw: 0 },
    lawyer_office: { dx: -140, dz: -758, yaw: 0 },
    handicraft_workshop: { dx: 140, dz: -758, yaw: 0 },
    carpentry_workshop: { dx: 285, dz: -758, yaw: 0 },
    community_hall: { dx: 435, dz: -758, yaw: 0 },
    social_care_home: { dx: 580, dz: -758, yaw: 0 },

    supermarket: { dx: -635, dz: -515, yaw: Math.PI / 2 },
    restaurant_osm: { dx: -635, dz: -465, yaw: Math.PI / 2 },
    cafe: { dx: -635, dz: -430, yaw: Math.PI / 2 },
    food_stall: { dx: -635, dz: -402, yaw: Math.PI / 2 },
    bakery: { dx: -635, dz: -372, yaw: Math.PI / 2 },
    grocery_store: { dx: -635, dz: -338, yaw: Math.PI / 2 },
    greengrocer: { dx: -635, dz: -306, yaw: Math.PI / 2 },
    clothing_store: { dx: -635, dz: -270, yaw: Math.PI / 2 },
    electronics_shop: { dx: -635, dz: -220, yaw: Math.PI / 2 },
    hardware_store: { dx: -635, dz: -172, yaw: Math.PI / 2 },
    barber: { dx: -635, dz: -140, yaw: Math.PI / 2 },
    tailor: { dx: -635, dz: -112, yaw: Math.PI / 2 },
    laundry: { dx: -635, dz: -82, yaw: Math.PI / 2 },
    car_workshop: { dx: -635, dz: 88, yaw: Math.PI / 2 },
    guest_house: { dx: -445, dz: 298, yaw: Math.PI },

    power_substation: { dx: 635, dz: -455, yaw: -Math.PI / 2 },
    water_pumping_station: { dx: 635, dz: -390, yaw: -Math.PI / 2 },
    water_tower: { dx: 635, dz: -325, yaw: -Math.PI / 2 },
    telephone_exchange: { dx: 635, dz: -260, yaw: -Math.PI / 2 },
    internet_hub: { dx: 635, dz: -195, yaw: -Math.PI / 2 },
    mobile_tower: { dx: 635, dz: -135, yaw: -Math.PI / 2 },
    waste_collection: { dx: 635, dz: -78, yaw: -Math.PI / 2 },
    recycling_point: { dx: 635, dz: 72, yaw: -Math.PI / 2 },
    public_toilet: { dx: 635, dz: 118, yaw: -Math.PI / 2 },
    atm_booth: { dx: 635, dz: 162, yaw: -Math.PI / 2 },

    marketplace: { dx: -565, dz: 395, yaw: Math.PI },
    wedding_hall: { dx: -285, dz: 395, yaw: Math.PI },
    call_center: { dx: -45, dz: 395, yaw: Math.PI },
    metro_station: { dx: 175, dz: 395, yaw: Math.PI },
    parking_garage: { dx: 355, dz: 485, yaw: Math.PI },
    hotel_osm: { dx: 642, dz: 250, yaw: Math.PI },

    petrol_pump: { dx: -635, dz: 298, yaw: Math.PI },
    ev_charging: { dx: -565, dz: 298, yaw: Math.PI },
    taxi_stand: { dx: -505, dz: 298, yaw: Math.PI },
    helipad: { dx: 595, dz: 275, yaw: 0 },

    houseboat: state.id === 'jk'
      ? { dx: 76, dz: -34, yaw: 0, worldAbs: true, waterY: -0.18 }
      : { dx: -165, dz: OCEAN_START_Z + 62, yaw: Math.PI / 2, waterY: -0.18 },
  };

  if (state.id === 'jk') {
    const jkOverrides: Record<string, CommercePlacementPlot> = {
      parking_garage: { dx: 355, dz: 485, yaw: Math.PI },
      hotel_osm: { dx: 642, dz: 250, yaw: Math.PI },
      metro_station: { dx: 175, dz: 395, yaw: Math.PI },
      helipad: { dx: 595, dz: 275, yaw: 0 },
      power_substation: { dx: 920, dz: -260, yaw: -Math.PI / 2 },
      water_pumping_station: { dx: 920, dz: -190, yaw: -Math.PI / 2 },
      water_tower: { dx: 920, dz: -125, yaw: -Math.PI / 2 },
      telephone_exchange: { dx: 920, dz: -65, yaw: -Math.PI / 2 },
      internet_hub: { dx: 920, dz: 90, yaw: -Math.PI / 2 },
      mobile_tower: { dx: 920, dz: 155, yaw: -Math.PI / 2 },
      waste_collection: { dx: -920, dz: -260, yaw: Math.PI / 2 },
      recycling_point: { dx: -920, dz: -195, yaw: Math.PI / 2 },
      public_toilet: { dx: -920, dz: -135, yaw: Math.PI / 2 },
      atm_booth: { dx: -920, dz: -80, yaw: Math.PI / 2 },
      houseboat: { dx: 76, dz: -34, yaw: 0, worldAbs: true, waterY: -0.18 },
    };
    return specs.map((spec) => ({
      spec,
      plot: jkOverrides[spec.id] ?? slotMap[spec.id] ?? { dx: -740, dz: -360, yaw: 0 },
    }));
  }

  return specs.map((spec, idx) => ({
    spec,
    plot: slotMap[spec.id] ?? {
      dx: -540 + (idx % 6) * 180,
      dz: 425 + Math.floor(idx / 6) * 45,
      yaw: Math.PI,
    },
  }));
}
