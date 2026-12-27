import type { WorldLocation } from '../types/game';

export const TOWN_LOCATIONS: WorldLocation[] = [
  {
    id: 'square',
    nameKey: 'locations.square.name',
    descKey: 'locations.square.desc',
    center: { x: 0, y: 0, z: 0 },
    radius: 10,
    accentColor: '#c9933b',
  },
  {
    id: 'bakery',
    nameKey: 'locations.bakery.name',
    descKey: 'locations.bakery.desc',
    center: { x: -17, y: 0, z: -12 },
    radius: 10,
    model: 'building_bakery.glb',
    buildingPos: { x: -19, y: 0, z: -16 },
    buildingRotY: 0.45,
    colliderSize: { x: 7.8, y: 6.2, z: 6.2 },
    accentColor: '#c94f3a',
  },
  {
    id: 'police',
    nameKey: 'locations.police.name',
    descKey: 'locations.police.desc',
    center: { x: 18, y: 0, z: -12 },
    radius: 10,
    model: 'building_police.glb',
    buildingPos: { x: 20, y: 0, z: -16 },
    buildingRotY: -0.45,
    colliderSize: { x: 8.6, y: 6.5, z: 6.6 },
    accentColor: '#36588c',
  },
  {
    id: 'office',
    nameKey: 'locations.office.name',
    descKey: 'locations.office.desc',
    center: { x: -18, y: 0, z: 12 },
    radius: 9,
    model: 'building_detective_office.glb',
    buildingPos: { x: -20, y: 0, z: 15 },
    buildingRotY: 2.65,
    colliderSize: { x: 7.2, y: 5.8, z: 6.0 },
    accentColor: '#6d5034',
  },
  {
    id: 'cafe',
    nameKey: 'locations.cafe.name',
    descKey: 'locations.cafe.desc',
    center: { x: 18, y: 0, z: 11 },
    radius: 10,
    model: 'building_cafe.glb',
    buildingPos: { x: 21, y: 0, z: 14 },
    buildingRotY: -2.55,
    colliderSize: { x: 7.6, y: 5.8, z: 6.0 },
    accentColor: '#2e6c50',
  },
  {
    id: 'museum',
    nameKey: 'locations.museum.name',
    descKey: 'locations.museum.desc',
    center: { x: 0, y: 0, z: -26 },
    radius: 12,
    model: 'building_museum.glb',
    buildingPos: { x: 0, y: 0, z: -31 },
    buildingRotY: 0,
    colliderSize: { x: 11.2, y: 7.5, z: 8.2 },
    accentColor: '#3b7d6f',
  },
  {
    id: 'residential',
    nameKey: 'locations.residential.name',
    descKey: 'locations.residential.desc',
    center: { x: -30, y: 0, z: 0 },
    radius: 11,
    accentColor: '#a8654b',
  },
  {
    id: 'park',
    nameKey: 'locations.park.name',
    descKey: 'locations.park.desc',
    center: { x: 0, y: 0, z: 24 },
    radius: 13,
    accentColor: '#488246',
  },
];

export interface ExtraBuilding {
  id: string;
  model: string;
  pos: { x: number; y: number; z: number };
  rotY: number;
  colliderSize: { x: number; y: number; z: number };
}

export const RESIDENTIAL_HOUSES: ExtraBuilding[] = [
  {
    id: 'house_north',
    model: 'building_house_a.glb',
    pos: { x: -34, y: 0, z: -7 },
    rotY: 1.48,
    colliderSize: { x: 6.6, y: 5.2, z: 5.8 },
  },
  {
    id: 'house_south',
    model: 'building_house_b.glb',
    pos: { x: -33, y: 0, z: 6 },
    rotY: 1.66,
    colliderSize: { x: 6.6, y: 5.4, z: 5.8 },
  },
  {
    id: 'house_east',
    model: 'building_house_a.glb',
    pos: { x: 35, y: 0, z: -1 },
    rotY: -1.58,
    colliderSize: { x: 6.6, y: 5.2, z: 5.8 },
  },
];

export const TOWN_BOUNDS = {
  minX: -46,
  maxX: 46,
  minZ: -42,
  maxZ: 40,
};
