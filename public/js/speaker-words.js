// Word lists for recognising speaker labels. Edit these lists to change what
// counts as a speaker. Rules: specs/02-03-timestamps-speakers-numbers/requirements.md R10-R12.
// All comparisons are in lower case.

// Labels AI transcribers use instead of a name (R11). A number may follow some of them.
export const GENERIC_LABELS = new Set([
  'speaker', 'participant', 'guest', 'unknown speaker', 'interviewer', 'interviewee', 'moderator', 'host',
]);
export const GENERIC_LABELS_WITH_NUMBER = new Set(['speaker', 'participant', 'guest']);

// Small words that may appear in lower case inside a name (R10).
export const SMALL_NAME_WORDS = new Set([
  'de', 'van', 'von', 'der', 'den', 'da', 'di', 'du', 'do', 'dos', 'das', 'del', 'della', 'le', 'la',
  'bin', 'binti', 'bint', 'ibn', 'al', 'el', 'ter', 'ten', 'y',
]);

// A whole label that is one of these is never a speaker (R12).
export const NEVER_SPEAKER_LABELS = new Set([
  'q', 'a', 're', 'fw', 'fwd', 'cc', 'ps', 'nb', 'fyi',
  'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday',
  'january', 'february', 'march', 'april', 'may', 'june', 'july', 'august',
  'september', 'october', 'november', 'december',
]);

// A label whose first word is one of these is never a speaker (R12): headings
// and notes in documents, and words that start ordinary sentences.
export const NEVER_SPEAKER_FIRST_WORDS = new Set([
  'note', 'notes', 'action', 'actions', 'agenda', 'summary', 'decision', 'decisions', 'question',
  'questions', 'answer', 'answers', 'subject', 'date', 'time', 'attendees', 'transcript', 'next',
  'update', 'updates', 'reminder', 'item', 'items', 'point', 'points', 'step', 'steps', 'option',
  'options', 'topic', 'important', 'warning', 'example', 'tip', 'location', 'minutes', 'apologies',
  'present', 'absent', 'status', 'result', 'results', 'outcome', 'background', 'total', 'deadline',
  'so', 'well', 'also', 'ok', 'okay', 'yes', 'no', 'right', 'now', 'basically', 'however', 'then',
  'and', 'but', 'or', 'because', 'hello', 'hi', 'hey', 'thanks', 'thank', 'sorry', 'please', 'look',
  'listen', 'remember', 'first', 'second', 'third', 'finally', 'plus', 'the', 'this', 'that', 'my',
  'our', 'your', 'their',
]);
