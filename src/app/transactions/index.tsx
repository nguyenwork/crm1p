import { ScrollView } from 'react-native';
import { Screen, ListHeader } from '../../components/ui';
import { Transactions } from '../../components/Transactions';
import { GUTTER } from '../../layout';

export default function TransactionList() {
  return (
    <Screen>
      <ListHeader title="Giao dịch" subtitle="Tra cứu · VND" addLabel="" />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: GUTTER, paddingTop: 12, paddingBottom: 140 }}
      >
        <Transactions />
      </ScrollView>
    </Screen>
  );
}
