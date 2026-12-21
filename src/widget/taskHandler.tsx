import React from 'react';
import type { WidgetTaskHandlerProps } from 'react-native-android-widget';
import { loadWidgetData } from './data';
import { FlowWidget } from './FlowWidget';

/** Lo llama Android al añadir, actualizar o redimensionar el widget. */
export async function widgetTaskHandler(props: WidgetTaskHandlerProps) {
  switch (props.widgetAction) {
    case 'WIDGET_ADDED':
    case 'WIDGET_UPDATE':
    case 'WIDGET_RESIZED': {
      const data = await loadWidgetData();
      props.renderWidget({ light: <FlowWidget data={data} theme="light" />, dark: <FlowWidget data={data} theme="dark" /> });
      break;
    }
    default:
      break;
  }
}
