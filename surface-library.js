// Base colours come from the level's palette. The captured texture adds a
// relative reflectance, so stained and bare timber can share the same scan.
// The channels of ARM are ambient occlusion, roughness and metalness.
export const finishes={
  wood:   {id:'fine_grained_wood',mean:[66,48,33],mix:.64,normal:.42,rough:.68},
  boards: {id:'rough_wood',mean:[107,98,87],mix:.69,normal:.36,rough:.81},
  wall:   {id:'grey_plaster',mean:[139,134,116],mix:.65,normal:.39,rough:.94},
  paving: {id:'concrete_wall_004',mean:[118,115,99],mix:.53,normal:.34,rough:.89},
  stone:  {id:'rock_face_03',mean:[132,106,81],mix:.81,normal:.72,rough:.97},
  bark:   {id:'bark_brown_01',mean:[116,95,54],mix:.88,normal:.72,rough:.99},
  tile:   {id:'grey_plaster',mean:[139,134,116],mix:.38,normal:.22,rough:.54},
  metal:  {id:'grey_plaster',mean:[139,134,116],mix:.28,normal:.14,rough:.49,metalness:.7},
  solid:  {rough:.78}
}
