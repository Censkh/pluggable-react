import * as React from "react";

export interface PluggableComponent<P>
  extends React.ForwardRefExoticComponent<React.PropsWithoutRef<P> & React.RefAttributes<any>> {
  id: string;
  replace: (newComponent: React.ComponentType<P> | null) => void;
  displayName: string;
  toString(): string;
}

export function createPluggable<P extends object>(
  id: string,
  DefaultComponent: React.ComponentType<P>,
): PluggableComponent<P> {
  let staticOverride: React.ComponentType<P> | null = null;

  const PluggableWrapper = React.forwardRef<any, P>((props, ref) => {
    const contextOverride = usePluggableComponentFromRegistry<React.ComponentType<P>>(id);
    const Component = contextOverride || staticOverride || DefaultComponent;
    return React.createElement(Component as any, { ...props, ref });
  });

  const pluggable = PluggableWrapper as PluggableComponent<P>;
  pluggable.id = id;
  pluggable.replace = (newComponent) => {
    staticOverride = newComponent;
  };
  pluggable.displayName = id;
  pluggable.toString = () => id;

  return pluggable;
}

// Map of component ids to their override components
export type ComponentOverrideMap = Record<string, React.ComponentType<any>>;

export interface PluggableComponentRegistryContextValue {
  components: ComponentOverrideMap;
}

export const PluggableComponentRegistryContext = React.createContext<PluggableComponentRegistryContextValue | null>(
  null,
);

export interface PluggableComponentRegistryProps {
  children: React.ReactNode;
  components?: ComponentOverrideMap;
}

/**
 * A provider that allows overriding pluggable components at any level of the component tree.
 *
 * @example
 * ```tsx
 * <PluggableComponentRegistry components={{ "MyApp.Button": CustomButton }}>
 *   <App />
 * </PluggableComponentRegistry>
 * ```
 */
export const PluggableComponentRegistry = ({ children, components = {} }: PluggableComponentRegistryProps) => {
  // Merge with parent context if it exists
  const parentContext = React.useContext(PluggableComponentRegistryContext);

  const mergedValue = React.useMemo(
    () => ({
      components: {
        ...parentContext?.components,
        ...components,
      },
    }),
    [parentContext, components],
  );

  return (
    <PluggableComponentRegistryContext.Provider value={mergedValue}>
      {children}
    </PluggableComponentRegistryContext.Provider>
  );
};

/**
 * Hook to retrieve a component override from the registry
 */
export const usePluggableComponentFromRegistry = <T extends React.ComponentType<any>>(
  idOrComponent: string | PluggableComponent<any>,
): T | undefined => {
  const context = React.useContext(PluggableComponentRegistryContext);
  const id = typeof idOrComponent === "string" ? idOrComponent : idOrComponent.id;
  return context?.components?.[id] as T | undefined;
};
