import { Menu, RadioGroup } from "@vidstack/react";
import {
  defaultLayoutIcons,
  type DefaultLayoutIcon,
} from "@vidstack/react/player/layouts/default";

export const MENU = defaultLayoutIcons.Menu;

export type Option = { readonly value: string; readonly label: string };

interface ChoiceProps {
  readonly label: string;
  readonly Icon: DefaultLayoutIcon;
  readonly value: string;
  readonly options: readonly Option[];
  readonly onChange: (value: string) => void;
}

export function Choice({ label, Icon, value, options, onChange }: ChoiceProps) {
  const shown = options.find((one) => one.value === value)?.label;
  return (
    <Menu.Root className="vds-menu">
      <Menu.Button className="vds-menu-item">
        <MENU.ArrowLeft className="vds-menu-close-icon vds-icon" />
        <Icon className="vds-menu-item-icon vds-icon" />
        <span className="vds-menu-item-label">{label}</span>
        <span className="vds-menu-item-hint">{shown}</span>
        <MENU.ArrowRight className="vds-menu-open-icon vds-icon" />
      </Menu.Button>
      <Menu.Items className="vds-menu-items">
        <RadioGroup.Root
          className="vds-radio-group"
          value={value}
          onChange={onChange}
        >
          {options.map((one) => (
            <RadioGroup.Item
              className="vds-radio"
              value={one.value}
              key={one.value}
            >
              <MENU.RadioCheck className="vds-icon" />
              <span className="vds-radio-label">{one.label}</span>
            </RadioGroup.Item>
          ))}
        </RadioGroup.Root>
      </Menu.Items>
    </Menu.Root>
  );
}
