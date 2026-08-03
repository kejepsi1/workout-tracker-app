import { useState } from "react";
import { StyleSheet, TextInput } from "react-native";
import { isEmptySetValue } from "../constants/set-values";
import { Colors } from "../constants/theme";

interface SetValueInputProps {
  value?: number;
  /** Weights accept decimals (2.5kg plates); reps and seconds are whole numbers. */
  allowDecimal?: boolean;
  /** Renders greyed out - the value is a placeholder, not logged work. */
  isSuggested?: boolean;
  onChangeValue: (value: number) => void;
  /** Fires alongside the internal clear-on-focus, never instead of it. */
  onFocus?: () => void;
}

// Strip anything that isn't part of a number, and keep at most one decimal
// point so the field can never hold something parseFloat would choke on.
const sanitize = (text: string, allowDecimal: boolean) => {
  if (!allowDecimal) return text.replace(/[^0-9]/g, '');
  const cleaned = text.replace(/[^0-9.]/g, '');
  const [whole, ...rest] = cleaned.split('.');
  return rest.length > 0 ? `${whole}.${rest.join('')}` : whole;
};

/**
 * Numeric input for a single set value (weight / reps / duration).
 *
 * Two things it exists to get right:
 *  - An unlogged value (0 or undefined) shows the "-" placeholder rather than a
 *    literal "0" the user has to delete first.
 *  - Focusing clears the field, so the first keystroke replaces the old value
 *    instead of appending to it (tapping a "0" and typing "8" used to yield 80).
 *    Nothing is committed on focus, so blurring without typing simply restores
 *    what was there.
 */
export function SetValueInput({
  value,
  allowDecimal = false,
  isSuggested = false,
  onChangeValue,
  onFocus,
}: SetValueInputProps) {
  // null = not being edited; show the committed value. A non-null draft (including
  // "") is what the user currently has typed.
  const [draft, setDraft] = useState<string | null>(null);

  // An empty value (undefined or 0) renders as nothing, which lets the "-"
  // placeholder show through.
  const committed = isEmptySetValue(value) ? '' : value!.toString();

  const handleChangeText = (text: string) => {
    const next = sanitize(text, allowDecimal);
    setDraft(next);

    const parsed = allowDecimal ? parseFloat(next) : parseInt(next, 10);
    onChangeValue(Number.isNaN(parsed) ? 0 : parsed);
  };

  return (
    <TextInput
      style={[styles.setInput, isSuggested && styles.suggestedInputText]}
      keyboardType={allowDecimal ? 'decimal-pad' : 'number-pad'}
      placeholder="-"
      placeholderTextColor={Colors.textSecondary}
      value={draft ?? committed}
      onFocus={() => {
        setDraft('');
        onFocus?.();
      }}
      onBlur={() => setDraft(null)}
      onChangeText={handleChangeText}
    />
  );
}

const styles = StyleSheet.create({
  setInput: {
    flex: 1,
    backgroundColor: Colors.card,
    color: Colors.text,
    textAlign: 'center',
    padding: 8,
    borderRadius: 8,
    fontSize: 16,
  },
  suggestedInputText: {
    color: Colors.textSecondary, // Renders pre-filled suggestions in gray/light-gray
  },
});
