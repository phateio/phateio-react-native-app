import React, {useState, useEffect, useCallback} from 'react';
import {
  SafeAreaView,
  StyleSheet,
  View,
  Text,
  Modal,
  Image,
  FlatList,
  TouchableHighlight,
  Linking,
  BackHandler,
} from 'react-native';
import TrackPlayer, {
  State,
  usePlaybackState,
  useProgress,
} from 'react-native-track-player';
import Icon from 'react-native-vector-icons/FontAwesome';
import moment from 'moment';

interface Track {
  artist: string;
  title: string;
  duration: number;
  playedtime?: string;
}

const STREAM_URL = 'https://phate.io/listen';
const PLAYLIST_URL = 'https://phate.io/playlist.json';
const WEBSITE_URL = 'https://phate.io';
const BACKGROUND_IMAGE = 'https://i.imgur.com/8BOmHBN.jpg';

function App(): React.JSX.Element {
  const [modalVisible, setModalVisible] = useState(false);
  const [playlist, setPlaylist] = useState<Track[]>([]);
  const playbackState = usePlaybackState();
  const progress = useProgress();

  // Initialize TrackPlayer
  useEffect(() => {
    const setupPlayer = async () => {
      try {
        await TrackPlayer.setupPlayer();
        await TrackPlayer.add({
          id: 'phateio-stream',
          url: STREAM_URL,
          title: 'PhateIO',
          artist: 'Loading...',
          isLiveStream: true,
        });
      } catch (error) {
        console.error('Failed to setup player:', error);
      }
    };

    setupPlayer();

    return () => {
      TrackPlayer.reset();
    };
  }, []);

  // Update playlist
  const updatePlaylist = useCallback(async () => {
    try {
      const response = await fetch(PLAYLIST_URL);
      const data: Track[] = await response.json();
      setPlaylist(data);
    } catch (error) {
      console.error('Failed to fetch playlist:', error);
    }
  }, []);

  // Fetch playlist on mount and when modal opens
  useEffect(() => {
    updatePlaylist();
    const interval = setInterval(updatePlaylist, 5000);
    return () => clearInterval(interval);
  }, [updatePlaylist]);

  // Handle back button
  useEffect(() => {
    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        if (modalVisible) {
          setModalVisible(false);
          return true;
        }
        return false;
      },
    );

    return () => backHandler.remove();
  }, [modalVisible]);

  const togglePlayback = async () => {
    const state = await TrackPlayer.getPlaybackState();

    if (state.state === State.Playing) {
      await TrackPlayer.pause();
    } else if (state.state === State.Paused) {
      await TrackPlayer.play();
    } else {
      await TrackPlayer.play();
    }
  };

  const exitApp = async () => {
    await TrackPlayer.reset();
    BackHandler.exitApp();
  };

  const openWebsite = () => {
    Linking.openURL(WEBSITE_URL).catch(err =>
      console.error('Failed to open URL:', err),
    );
  };

  const secondsToTime = (seconds: number): string => {
    const min = Math.floor(seconds / 60);
    const sec = Math.floor(seconds % 60);
    return `${min}:${sec.toString().padStart(2, '0')}`;
  };

  const getTimeLeft = (track: Track): string => {
    if (track.playedtime && moment(track.playedtime).unix() > 0) {
      const timeleft =
        track.duration - moment().diff(moment(track.playedtime)) / 1000;
      return secondsToTime(Math.max(0, timeleft));
    }
    return secondsToTime(track.duration);
  };

  const getNowPlaying = (): Track | null => {
    return playlist.length > 0 ? playlist[0] : null;
  };

  const currentTrack = getNowPlaying();
  const currentTime = moment().format('LT');
  const isPlaying = playbackState.state === State.Playing;

  return (
    <SafeAreaView style={styles.container}>
      {/* Background Image */}
      <Image source={{uri: BACKGROUND_IMAGE}} style={styles.background} />

      {/* Drawer Menu (Simplified as overlay for now) */}
      {/* You can integrate react-navigation drawer if needed */}

      {/* Clock */}
      <Text style={styles.clock}>{currentTime}</Text>

      {/* Play/Pause Button */}
      <View style={styles.playerPlayButton}>
        <TouchableHighlight onPress={togglePlayback} underlayColor="transparent">
          <Icon
            name={isPlaying ? 'pause-circle-o' : 'play-circle-o'}
            size={100}
            color="white"
          />
        </TouchableHighlight>
      </View>

      {/* Now Playing */}
      <TouchableHighlight
        style={styles.playerNowPlayingContainer}
        onPress={() => setModalVisible(true)}
        underlayColor="rgba(0, 0, 0, 0.4)">
        <View>
          <Text numberOfLines={2} style={styles.playerNowPlayingText}>
            {currentTrack
              ? `${currentTrack.artist} - ${currentTrack.title}`
              : 'Loading...'}
          </Text>
          <Text style={styles.playerNowPlayingText}>
            {currentTrack
              ? `${getTimeLeft(currentTrack)} / ${secondsToTime(
                  currentTrack.duration,
                )}`
              : ' '}
          </Text>
        </View>
      </TouchableHighlight>

      {/* Menu Buttons */}
      <View style={styles.menuContainer}>
        <TouchableHighlight
          style={styles.menuButton}
          onPress={openWebsite}
          underlayColor="rgba(255, 255, 255, 0.1)">
          <Text style={styles.menuButtonText}>
            <Icon name="external-link-square" size={18} color="white" /> Open
            Website
          </Text>
        </TouchableHighlight>
        <TouchableHighlight
          style={styles.menuButton}
          onPress={exitApp}
          underlayColor="rgba(255, 255, 255, 0.1)">
          <Text style={styles.menuButtonText}>
            <Icon name="sign-out" size={18} color="white" /> Exit
          </Text>
        </TouchableHighlight>
      </View>

      {/* Playlist Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}>
        <TouchableHighlight
          style={styles.modalContainer}
          onPress={() => setModalVisible(false)}
          underlayColor="transparent">
          <FlatList
            data={playlist}
            keyExtractor={(item, index) => `${item.title}-${index}`}
            renderItem={({item}) => (
              <Text style={styles.playlistItem}>
                <Icon name="asterisk" size={20} color="white" />{' '}
                {item.artist} - {item.title} ( {getTimeLeft(item)} /{' '}
                {secondsToTime(item.duration)} )
              </Text>
            )}
          />
        </TouchableHighlight>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'space-around',
    alignItems: 'stretch',
    backgroundColor: '#202020',
  },
  background: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
  },
  clock: {
    fontSize: 60,
    textAlign: 'center',
    color: '#EEEEEE',
    textShadowColor: '#111111',
    textShadowOffset: {width: 1, height: 1},
    textShadowRadius: 2,
  },
  playerPlayButton: {
    alignItems: 'center',
  },
  playerNowPlayingContainer: {
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
    padding: 5,
  },
  playerNowPlayingText: {
    fontSize: 24,
    textAlign: 'center',
    color: '#EEEEEE',
    textShadowColor: '#111111',
    textShadowOffset: {width: 1, height: 1},
    textShadowRadius: 2,
  },
  menuContainer: {
    padding: 10,
  },
  menuButton: {
    padding: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    marginVertical: 5,
    borderRadius: 5,
  },
  menuButtonText: {
    color: 'white',
    fontSize: 18,
  },
  modalContainer: {
    flex: 1,
    padding: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
  },
  playlistItem: {
    fontSize: 20,
    color: 'white',
    padding: 10,
  },
});

export default App;
