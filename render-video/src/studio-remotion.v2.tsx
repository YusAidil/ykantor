import React, { useMemo } from "react";
import { Composition as RemotionComposition } from "remotion";
import { SafeZoneV2 } from "./SafeZoneV2";

export * from "remotion";

export const Composition: typeof RemotionComposition = (props) => {
  const component = "component" in props ? props.component : undefined;
  const Wrapped = useMemo(() => {
    if (!component) return undefined;
    const Original = component as React.ComponentType<Record<string, unknown>>;
    return function CompositionWithGuides(input: Record<string, unknown>) {
      return <><Original {...input} /><SafeZoneV2 /></>;
    };
  }, [component]);
  // Episode templates use an eager component. Other composition declarations pass through.
  const Base = RemotionComposition as React.ComponentType<Record<string, unknown>>;
  return <Base {...props} {...(Wrapped ? { component: Wrapped } : {})} />;
};
