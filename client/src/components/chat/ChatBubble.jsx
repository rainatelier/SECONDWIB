import ChatIcon from './ChatIcons'
import { clockTime } from '../../utils/messageHelpers'

function ChatBubble({ message, showRead }) {
  return (
    <div className={`cm ${message.fromAdmin ? 'ad' : 'me'}`}>
      <div className="cbub">{message.text}</div>
      <div className="ct">
        {clockTime(message.createdAt)}
        {showRead && message.isRead && (
          <span className="cr2">
            <ChatIcon name="checks" />
            Read
          </span>
        )}
      </div>
    </div>
  )
}

export default ChatBubble