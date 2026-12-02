import { z } from 'zod';
import { ENGINEERING_LAYER_IDS, idSchema, orderSchema, todo } from './common';

export const engineeringLayerShared = z.strictObject({
  id: z.enum(ENGINEERING_LAYER_IDS),
  order: orderSchema,
  skills: z.array(todo()),
});
export const engineeringShared = z.array(engineeringLayerShared);

export const engineeringLayerLocale = z.strictObject({ title: todo(), description: todo() });
export const engineeringLocale = z.strictObject({
  intro: todo(),
  layers: z.record(idSchema, engineeringLayerLocale),
});

export type EngineeringLayer = z.infer<typeof engineeringLayerShared> &
  z.infer<typeof engineeringLayerLocale>;
export type Engineering = { intro: string; layers: EngineeringLayer[] };
