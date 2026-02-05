import React, { FC, ReactElement, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Route, Switch, useHistory, useLocation } from "react-router-dom";
import { Stomp, CompatClient } from "@stomp/stompjs";
import SockJS from "sockjs-client";
import CssBaseline from "@material-ui/core/CssBaseline";
import { MuiThemeProvider, Theme } from "@material-ui/core";
import { createTheme } from "@material-ui/core/styles";
import { ThemeOptions } from "@material-ui/core/styles/createTheme";
import { deepmerge } from "@mui/utils";

// Pages & Components
import Authentication from "./pages/Authentication/Authentication";
import Home from "./pages/Home/Home";
import { Layout } from "./pages/Layout";
import UserPage from "./pages/UserPage/UserPage";
import Explore from "./pages/Explore/Explore";
import FollowingFollowers from "./pages/FollowingFollowers/FollowingFollowers";
import TweetImageModal from "./components/TweetImageModal/TweetImageModal";
import Login from "./pages/Login/Login";
import ForgotPassword from "./pages/ForgotPassword/ForgotPassword";
import Bookmarks from "./pages/Bookmarks/Bookmarks";
import Notifications from "./pages/Notifications/Notifications";
import NotificationInfo from "./pages/Notifications/NotificationsPage/NotificationInfo/NotificationInfo";
import Messages from "./pages/Messages/Messages";
import Lists from "./pages/Lists/Lists";
import FullList from "./pages/FullList/FullList";
import SuggestedLists from "./pages/SuggestedLists/SuggestedLists";
import ListsMemberships from "./pages/Lists/ListsMemberships/ListsMemberships";
import Settings from "./pages/Settings/Settings";
import NotificationsTimeline from "./pages/Notifications/NotificationsPage/NotificationsTimeline/NotificationsTimeline";
import FollowersYouKnow from "./pages/FollowersYouKnow/FollowersYouKnow";
import UserImageModal from "./pages/UserPage/UserImageModal/UserImageModal";
import QuoteTweets from "./pages/QuoteTweets/QuoteTweets";
import FullTweet from "./pages/FullTweet/FullTweet";
import Connect from "./pages/Connect/Connect";
import Trends from "./pages/Trends/Trends";
import Topics from "./pages/Topics/Topics";
import UserTopics from "./pages/UserTopics/UserTopics";
import ActionSnackbar from "./components/ActionSnackbar/ActionSnackbar";

// Redux
import { selectIsAuth, selectUserDataId, selectUserStatus } from "./store/ducks/user/selectors";
import { fetchUserData, setNewMention, setNewNotification, setUnreadMessage } from "./store/ducks/user/actionCreators";
import { setChatMessage } from "./store/ducks/chatMessages/actionCreators";
import { setNotification, updateNotificationInfoTweet } from "./store/ducks/notifications/actionCreators";
import { selectNotificationsList } from "./store/ducks/notifications/selectors";
import { setScheduledTweets, setTweet, setUpdatedTweet, setVote } from "./store/ducks/tweets/actionCreators";
import { fetchTags } from "./store/ducks/tags/actionCreators";
import { fetchRelevantUsers } from "./store/ducks/users/actionCreators";
import { setUpdatedListTweet, setVoteListTweet } from "./store/ducks/list/actionCreators";

// Constants & Types
import { WS_URL } from "./constants/endpoint-constants";
import { 
    ACCOUNT_FORGOT, ACCOUNT_LOGIN, ACCOUNT_SIGNIN, BOOKMARKS, HOME, 
    HOME_CONNECT, HOME_TWEET, LISTS, LISTS_MEMBERSHIPS, MESSAGES, 
    MODAL, NOTIFICATION, NOTIFICATIONS, NOTIFICATIONS_TIMELINE, 
    PROFILE, PROFILE_HEADER_PHOTO, PROFILE_PHOTO, QUOTES, SEARCH, 
    SETTINGS, SUGGESTED, TOPICS, USER, USER_FOLLOWERS_YOU_FOLLOW 
} from "./constants/path-constants";
import { 
    TOPIC_CHAT, TOPIC_FEED, TOPIC_FEED_ADD, TOPIC_FEED_SCHEDULE, 
    TOPIC_FEED_VOTE, TOPIC_MENTIONS, TOPIC_NOTIFICATIONS 
} from "./constants/ws-constants";
import { BACKGROUND, COLOR, TOKEN } from "./constants/common-constants";
import { BackgroundTheme, ColorScheme, LoadingStatus } from "./types/common";
import { 
    blueColor, crimsonColor, defaultTheme, dimTheme, greenColor, 
    lightsOutTheme, orangeColor, violetColor, yellowColor 
} from "./theme";

const App: FC = (): ReactElement => {
    const history = useHistory();
    const dispatch = useDispatch();
    const myProfileId = useSelector(selectUserDataId);
    const notifications = useSelector(selectNotificationsList);
    const isAuth = useSelector(selectIsAuth);
    const loadingStatus = useSelector(selectUserStatus);
    
    const [theme, setTheme] = useState<Theme>(defaultTheme);
    const [colorScheme, setColorScheme] = useState<ThemeOptions>(blueColor as ThemeOptions);

    const location = useLocation<{ background: any }>();
    const background = location.state && location.state.background;
    const isReady = loadingStatus !== LoadingStatus.NEVER && loadingStatus !== LoadingStatus.LOADING;

    useEffect(() => {
        dispatch(fetchUserData());
        
        const storedBackground = localStorage.getItem(BACKGROUND);
        const storedColor = localStorage.getItem(COLOR);
        processColorScheme((storedColor !== null) ? storedColor as ColorScheme : ColorScheme.BLUE);
        processBackgroundColor(storedBackground as BackgroundTheme);
    }, []);

    useEffect(() => {
        if (!isAuth && isReady && !location.pathname.includes(ACCOUNT_LOGIN)) {
            history.push(ACCOUNT_SIGNIN);
        }
    }, [isAuth, isReady]);

    // WebSocket Connection
    useEffect(() => {
        let stompClient: CompatClient | null = null;
        const token = localStorage.getItem(TOKEN);

        // We only connect if we have a token to avoid unnecessary 401s in logs
        if (token) {
            const socket = new SockJS(WS_URL);
            // ✅ Fix: Use the factory function properly to avoid the "did not receive a factory" warning
            stompClient = Stomp.over(() => socket);
            
            // ✅ Fix: Headers must be passed to connect
            const headers = { Authorization: `Bearer ${token}` };

            stompClient.connect(headers, () => {
                // Global Feeds
                stompClient?.subscribe(TOPIC_FEED, (response) => {
                    const tweet = JSON.parse(response.body);
                    dispatch(setUpdatedTweet(tweet));
                    dispatch(setUpdatedListTweet(tweet));
                    dispatch(updateNotificationInfoTweet(tweet));
                });

                stompClient?.subscribe(TOPIC_FEED_ADD, (response) => {
                    dispatch(setTweet(JSON.parse(response.body)));
                });

                stompClient?.subscribe(TOPIC_FEED_VOTE, (response) => {
                    const vote = JSON.parse(response.body);
                    dispatch(setVote(vote));
                    dispatch(setVoteListTweet(vote));
                });

                // User Specific Feeds
                if (myProfileId) {
                    stompClient?.subscribe(TOPIC_CHAT(myProfileId), (response) => {
                        const message = JSON.parse(response.body);
                        dispatch(setChatMessage(message));
                        if (myProfileId !== message.author.id) {
                            dispatch(setUnreadMessage(message));
                        }
                    });

                    stompClient?.subscribe(TOPIC_NOTIFICATIONS(myProfileId), (response) => {
                        const notification = JSON.parse(response.body);
                        if (!notifications.find(n => n.id === notification.id)) {
                            dispatch(setNotification(notification));
                            dispatch(setNewNotification());
                        }
                    });
                }
            }, (error: any) => {
                console.error("STOMP error", error);
            });
        }

        return () => {
            if (stompClient && stompClient.connected) {
                stompClient.disconnect();
            }
        };
    }, [myProfileId, isAuth]);

    const processBackgroundColor = (background: BackgroundTheme): void => {
        if (background === BackgroundTheme.DEFAULT) setTheme(defaultTheme);
        else if (background === BackgroundTheme.DIM) setTheme(dimTheme);
        else if (background === BackgroundTheme.LIGHTS_OUT) setTheme(lightsOutTheme);
    };

    const processColorScheme = (color: ColorScheme): void => {
        const schemes = {
            [ColorScheme.BLUE]: blueColor,
            [ColorScheme.YELLOW]: yellowColor,
            [ColorScheme.CRIMSON]: crimsonColor,
            [ColorScheme.VIOLET]: violetColor,
            [ColorScheme.ORANGE]: orangeColor,
            [ColorScheme.GREEN]: greenColor,
        };
        setColorScheme(schemes[color] || blueColor);
    };

    const changeBackgroundColor = (background: BackgroundTheme): void => {
        processBackgroundColor(background);
        localStorage.setItem(BACKGROUND, background);
    };

    const changeColorScheme = (color: ColorScheme): void => {
        processColorScheme(color);
        localStorage.setItem(COLOR, color);
    };

    return (
        <MuiThemeProvider theme={createTheme(deepmerge(theme, colorScheme))}>
            <CssBaseline />
            <div className="App">
                <Layout changeBackgroundColor={changeBackgroundColor} changeColorScheme={changeColorScheme}>
                    <Switch location={background || location}>
                        <Route path={ACCOUNT_SIGNIN} component={Authentication} exact />
                        <Route path={ACCOUNT_LOGIN} component={Login} exact />
                        <Route path={ACCOUNT_FORGOT} component={ForgotPassword} />
                        <Route path={HOME} component={Home} exact />
                        <Route path={HOME_CONNECT} component={Connect} exact />
                        <Route path={`${HOME_TWEET}/:id`} component={FullTweet} exact />
                        <Route path={SEARCH} component={Explore} />
                        <Route path={NOTIFICATIONS} component={Notifications} />
                        <Route path={NOTIFICATIONS_TIMELINE} component={NotificationsTimeline} exact />
                        <Route path={`${NOTIFICATION}/:id`} component={NotificationInfo} exact />
                        <Route path={MESSAGES} component={Messages} />
                        <Route path={SETTINGS} render={() => <Settings changeBackgroundColor={changeBackgroundColor} changeColorScheme={changeColorScheme} />} />
                        <Route path={BOOKMARKS} component={Bookmarks} />
                        <Route path={`${TOPICS}/:topics`} component={Topics} />
                        <Route path={`${QUOTES}/:tweetId`} component={QuoteTweets} />
                        <Route path={SUGGESTED} component={SuggestedLists} />
                        <Route path={LISTS} component={Lists} exact />
                        <Route path={`${LISTS_MEMBERSHIPS}/:id`} component={ListsMemberships} exact />
                        <Route path={`${LISTS}/:listId`} component={FullList} exact />
                        <Route path={`${PROFILE}/:userId`} component={UserPage} exact />
                        <Route path={`${PROFILE}/:userId${TOPICS}`} component={UserTopics} exact />
                        <Route path={`${USER_FOLLOWERS_YOU_FOLLOW}/:id`} component={FollowersYouKnow} exact />
                        <Route path={`${USER}/:id/:follow`} component={FollowingFollowers} exact />
                    </Switch>
                    {background && <Route path={`${MODAL}/:id`} children={<TweetImageModal />} />}
                    {background && <Route path={`${PROFILE_PHOTO}/:id`} children={<UserImageModal />} />}
                    {background && <Route path={`${PROFILE_HEADER_PHOTO}/:id`} children={<UserImageModal />} />}
                </Layout>
                <ActionSnackbar />
            </div>
        </MuiThemeProvider>
    );
};

export default App;