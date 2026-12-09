import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useAppTheme } from "../lib/ThemeContext";

type InlineErrorProps = {
  message: string;
  onRetry: () => void;
  compact?: boolean;
};

/**
 * Retryable error surface shared by bus screens.
 * A full card by default; `compact` renders a single-row banner for use
 * above content that is still useful.
 */
export function InlineError({
  message,
  onRetry,
  compact = false,
}: InlineErrorProps): React.JSX.Element {
  const { colors } = useAppTheme();

  return (
    <View
      style={[
        styles.card,
        compact ? styles.compact : styles.full,
        { borderColor: colors.border },
      ]}
    >
      <Text style={[styles.message, compact && styles.messageCompact, { color: colors.mutedFg }]}>
        {message}
      </Text>
      <Pressable onPress={onRetry} accessibilityRole="button">
        <Text style={[styles.retry, { color: colors.primary }]}>Tap to retry</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
  },
  full: {
    gap: 8,
  },
  compact: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  message: {
    fontSize: 13,
  },
  messageCompact: {
    flex: 1,
  },
  retry: {
    fontSize: 12,
    fontWeight: "700",
  },
});
