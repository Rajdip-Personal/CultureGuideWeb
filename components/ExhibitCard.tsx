import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Exhibit } from '../types';

interface ExhibitCardProps {
  exhibit: Exhibit;
  onPress?: () => void;
}

export default function ExhibitCard({ exhibit, onPress }: ExhibitCardProps) {
  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.7}>
      <View>
        <Text style={styles.title}>{exhibit.title}</Text>
        {exhibit.category && (
          <Text style={styles.category}>{exhibit.category}</Text>
        )}
        <Text style={styles.description}>{exhibit.description}</Text>
        {exhibit.location && (
          <Text style={styles.location}>Location: {exhibit.location}</Text>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    padding: 20,
    marginBottom: 15,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  category: {
    fontSize: 12,
    color: '#007AFF',
    fontWeight: '600',
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  description: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    marginBottom: 8,
  },
  location: {
    fontSize: 12,
    color: '#999',
    fontStyle: 'italic',
  },
});
