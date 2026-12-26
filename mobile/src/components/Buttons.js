import { Pressable, Text } from 'react-native';

export function Button({ theme, title, color, disabled, onPress }) {
  const { styles } = theme;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        color && { backgroundColor: color },
        (disabled || pressed) && styles.disabled,
      ]}
    >
      <Text style={styles.buttonText}>{title}</Text>
    </Pressable>
  );
}

/** One option in a row where only one can be selected. */
export function Choice({ theme, title, selected, color, role = 'radio', onPress }) {
  const { styles } = theme;
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityState={role === 'tab' ? { selected } : { checked: selected }}
      onPress={onPress}
      style={[
        styles.choice,
        selected && styles.choiceActive,
        selected && color && { borderColor: color },
      ]}
    >
      <Text style={[styles.choiceText, selected && styles.choiceTextActive]}>{title}</Text>
    </Pressable>
  );
}
