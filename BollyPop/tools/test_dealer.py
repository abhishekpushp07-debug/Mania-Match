"""Small independent probes for the recovered guide dealer."""
import unittest
from unittest.mock import patch
import levels


class DealerTests(unittest.TestCase):
    def test_rejects_exhausted_bank(self):
        with self.assertRaisesRegex(SystemExit, r'^B level 1: only 0 new matches fit$'):
            levels.build([])

    def test_multiple_right_answers_never_share_a_deal(self):
        def match(child, parent):
            return dict(c=child, p=parent, rel='B1')
        edges = [match('m:Darr', 'a:SRK'), match('m:Darr', 'a:Sunny'),
                 match('m:Gadar', 'a:Sunny'), match('m:Jawan', 'a:SRK')]
        board = levels.Level(1, levels.BankTruth(edges))
        board.add(edges[0], 0)
        self.assertFalse(board.can_add(edges[1]))
        self.assertFalse(board.can_add(edges[2]))
        self.assertTrue(board.can_add(edges[3]))

    def test_stable_id_order_spares_and_source_preservation(self):
        rows = [dict(mode=mode, rel=mode+'1', c=f'f:{mode}{i}', p=f'a:{mode}{i//4}', d=i, src='sample')
                for mode in 'PCB' for i in range(30)]
        with patch.object(levels, 'LEVELS', 2):
            matches, boards = levels.build(rows)
            self.assertEqual((matches, boards), levels.build(rows))
        self.assertEqual([b['id'] for b in boards], [1, 2, 1001, 1002, 2001, 2002])
        self.assertEqual([b['fresh'] for b in boards], [10, 10, 5, 5, 5, 5])
        self.assertEqual(sum(m['level'] == 0 for m in matches), 50)
        self.assertFalse(any('level' in row for row in rows))


if __name__ == '__main__':
    unittest.main()
