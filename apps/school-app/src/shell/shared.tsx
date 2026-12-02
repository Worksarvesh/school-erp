import React from 'react';
import { Platform, Share, View } from 'react-native';
import type { Credentials } from '@/core/api/types';
import { Banner, Button, Card, Code, Sheet, T, toast, useT } from '@/ui';

/** Copies on web; opens the share sheet on phones (no clipboard dependency needed). */
export async function copyOrShare(text: string, what = 'Copied'): Promise<void> {
  if (Platform.OS === 'web') {
    try {
      await navigator.clipboard.writeText(text);
      toast(what);
      return;
    } catch {
      // fall through to share
    }
  }
  try {
    await Share.share({ message: text });
  } catch {
    toast('Could not share. Write it down instead.', 'bad');
  }
}

/**
 * Shows a new username and temporary password exactly once. Nothing is stored: when the sheet is
 * closed the password is gone (a new one can be issued with Reset password).
 */
export function CredentialsSheet({
  credentials,
  name,
  onClose,
  title = 'Account created',
}: {
  credentials: Credentials | null;
  name: string;
  onClose: () => void;
  title?: string;
}) {
  const { c } = useT();
  if (!credentials) return null;
  const message =
    `${name}, your school app sign-in:\n` +
    `Username: ${credentials.username}\n` +
    `Temporary password: ${credentials.temporaryPassword}\n` +
    'You will be asked to choose your own password when you first sign in.';
  return (
    <Sheet
      open
      onClose={onClose}
      title={title}
      footer={
        <View style={{ gap: 8 }}>
          <Button
            label="Share sign-in details"
            icon="share"
            onPress={() => void copyOrShare(message, 'Sign-in details copied')}
          />
          <Button label="Done" variant="outline" onPress={onClose} />
        </View>
      }
    >
      <T tone="mut" style={{ marginBottom: 12 }}>
        Give these to {name}. The password is shown only now.
      </T>
      <Card pad>
        <T size={12.5} tone="mut">
          Username
        </T>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
          <View style={{ flex: 1 }}>
            <Code size={18}>{credentials.username}</Code>
          </View>
          <Button
            small
            variant="ghost"
            icon="copy"
            label="Copy"
            onPress={() => void copyOrShare(credentials.username, 'Username copied')}
          />
        </View>
        <View style={{ height: 1, backgroundColor: c.line, marginBottom: 12 }} />
        <T size={12.5} tone="mut">
          Temporary password
        </T>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <Code size={22}>{credentials.temporaryPassword}</Code>
          </View>
          <Button
            small
            variant="ghost"
            icon="copy"
            label="Copy"
            onPress={() => void copyOrShare(credentials.temporaryPassword, 'Password copied')}
          />
        </View>
      </Card>
      <Banner
        tone="warn"
        text="This password is not stored anywhere. If it is lost, issue a new one with Reset password."
      />
    </Sheet>
  );
}
