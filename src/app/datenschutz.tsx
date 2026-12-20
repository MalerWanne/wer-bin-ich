import * as WebBrowser from 'expo-web-browser';

import { Body, Button, Card, Heading, Screen } from '@/components/ui';
import { PRIVACY_SECTIONS, PRIVACY_UPDATED, PRIVACY_URL } from '@/legal/privacy';

export default function Datenschutz() {
  return (
    <Screen>
      <Body soft>Stand: {PRIVACY_UPDATED}</Body>
      {PRIVACY_SECTIONS.map((section) => (
        <Card key={section.title}>
          <Heading>{section.title}</Heading>
          <Body>{section.text}</Body>
        </Card>
      ))}
      {PRIVACY_URL ? (
        <Button
          testID="privacy-web"
          label="Im Browser öffnen"
          kind="secondary"
          onPress={() => WebBrowser.openBrowserAsync(PRIVACY_URL)}
        />
      ) : null}
    </Screen>
  );
}
